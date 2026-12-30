import { createHash } from "crypto";

/**
 * Server-only probe for Hindi-dub availability on the third-party embed.
 *
 * The BingeAPI player fetches an encrypted server list (`/api/player/sources`)
 * and per-server streams (`/api/player/resolve?src=...`). Each resolved server
 * reports its `audios` tracks; if any track is labelled "Hindi" the title has a
 * Hindi dub on that server.
 *
 * The responses are encrypted with a SHA-256 keystream cipher, reimplemented
 * below so we can read them without a browser.
 */

const DEFAULT_KEY = "8d0332232640f6e6a422f2603be4be29";
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Safari/537.36";
const EMBED_ORIGIN = "https://bingeapi.st";

/* ----------------------------- crypto helpers ----------------------------- */

function sha256(bytes: Uint8Array): Uint8Array {
  return new Uint8Array(createHash("sha256").update(Buffer.from(bytes)).digest());
}
function utf8(s: string): Uint8Array {
  return new TextEncoder().encode(s);
}
function utf8Decode(b: Uint8Array): string {
  return new TextDecoder().decode(b);
}
function b64urlDecode(s: string): Uint8Array {
  const norm = String(s).replace(/-/g, "+").replace(/_/g, "/");
  return new Uint8Array(Buffer.from(norm, "base64"));
}
function deriveKey(ticket: string): Uint8Array {
  return sha256(utf8(DEFAULT_KEY + String(ticket)));
}
/** SHA-256 keystream XOR: block = sha256(key ‖ iv ‖ uint32BE(counter)), 32B blocks. */
function streamXor(key: Uint8Array, iv: Uint8Array, data: Uint8Array): Uint8Array {
  const BLOCK = 32;
  const out = new Uint8Array(data.length);
  const pre = new Uint8Array(key.length + iv.length);
  pre.set(key, 0);
  pre.set(iv, key.length);
  const buf = new Uint8Array(pre.length + 4);
  buf.set(pre, 0);
  let counter = 0;
  for (let off = 0; off < data.length; off += BLOCK) {
    buf[pre.length] = (counter >>> 24) & 0xff;
    buf[pre.length + 1] = (counter >>> 16) & 0xff;
    buf[pre.length + 2] = (counter >>> 8) & 0xff;
    buf[pre.length + 3] = counter & 0xff;
    const ks = sha256(buf);
    const len = Math.min(BLOCK, data.length - off);
    for (let i = 0; i < len; i++) out[off + i] = data[off + i] ^ ks[i];
    counter++;
  }
  return out;
}
function decrypt(enc: string, key: Uint8Array): string | null {
  const c = b64urlDecode(enc);
  if (!c || c.length < 16) return null;
  const iv = c.slice(0, 16);
  const ct = c.slice(16);
  return utf8Decode(streamXor(key, iv, ct));
}

/* --------------------------- embed config decode -------------------------- */

/** The embed page hides `window.__BB_PLAYER__` inside a k/d XOR-encoded script. */
function decodeEmbedConfig(html: string): string | null {
  const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  for (const s of scripts) {
    const k = s.match(/k=\[([0-9,]+)\]/);
    const d = s.match(/d=\[([0-9,]+)\]/);
    if (!k || !d) continue;
    const kk = k[1].split(",").map(Number);
    const dd = d[1].split(",").map(Number);
    let out = "";
    for (let i = 0; i < dd.length; i++) out += String.fromCharCode(dd[i] ^ kk[i % kk.length]);
    if (out.includes("__BB_PLAYER__")) return out;
  }
  return null;
}

/* -------------------------------- network -------------------------------- */

async function fetchEmbedTicket(path: string, serverSlot = 81): Promise<string | null> {
  try {
    const res = await fetch(`${EMBED_ORIGIN}/embed/${path}?servers=${serverSlot}&autoplay=0`, {
      headers: { "User-Agent": UA },
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return null;
    const html = await res.text();
    const cfg = decodeEmbedConfig(html);
    if (!cfg) return null;
    return cfg.match(/ticket:\s*"([^"]+)"/)?.[1] ?? null;
  } catch {
    return null;
  }
}

async function apiGet(path: string, ticket: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(EMBED_ORIGIN + path, {
      headers: {
        "User-Agent": UA,
        Accept: "application/json, text/plain, */*",
        "X-BB-Player": "1",
        "X-BB-Ticket": ticket,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as Record<string, unknown>;
    if (typeof json.enc === "string") {
      const plain = decrypt(json.enc, deriveKey(ticket));
      return plain ? (JSON.parse(plain) as Record<string, unknown>) : null;
    }
    return json;
  } catch {
    return null;
  }
}

/* -------------------------------- probe ---------------------------------- */

export type HindiProbe = {
  hasHindi: boolean;
  /** Our server id that carries the Hindi track, if any (best to auto-select). */
  hindiServerId: "nation" | "canopus" | null;
  /** True when the chosen server lists Hindi as the very first audio track. */
  hindiFirst: boolean;
  /** Which server labels carried a Hindi track (for debugging / logging). */
  servers: { label: string; audios: string[] }[];
};

/** Maps the embed's provider labels to our internal server ids. */
const LABEL_TO_SERVER: Record<string, "nation" | "canopus"> = {
  aldebaran: "nation",
  canopus: "canopus",
};

const cache = new Map<string, { at: number; value: HindiProbe | null }>();
const TTL = 24 * 60 * 60 * 1000; // 24h

/**
 * Returns whether the title has a Hindi audio track on the embed, or `null`
 * when the probe can't reach the third-party service (so callers can fall back
 * to showing the Hindi option rather than hiding it).
 *
 * Prefers a server where Hindi is the *first* track, so the player starts in
 * Hindi without the viewer having to switch languages.
 */
export async function probeHindiDub(
  type: "movie" | "tv",
  id: number | string
): Promise<HindiProbe | null> {
  const key = `${type}:${id}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value;

  const path = type === "tv" ? `tv/${id}/1/1` : `movie/${id}`;
  const ticket = await fetchEmbedTicket(path);
  if (!ticket) {
    cache.set(key, { at: Date.now(), value: null });
    return null;
  }

  const sources = await apiGet("/api/player/sources", ticket);
  const servers = (sources?.servers as { label?: string; source_url?: string }[] | undefined) ?? [];
  if (!servers.length) {
    cache.set(key, { at: Date.now(), value: null });
    return null;
  }

  const found: { label: string; audios: string[] }[] = [];
  let best: { id: "nation" | "canopus"; first: boolean } | null = null;
  // Only the top few servers ever expose multi-audio tracks; check a handful.
  for (const s of servers.slice(0, 5)) {
    if (!s.source_url) continue;
    const d = await apiGet(`/api/player/resolve?src=${encodeURIComponent(s.source_url)}`, ticket);
    const audios = ((d?.audios as { label?: string }[] | undefined) ?? []).map((a) => String(a.label ?? ""));
    if (audios.length) found.push({ label: s.label ?? "?", audios });
    const hindiAt = audios.findIndex((a) => /hindi/i.test(a));
    if (hindiAt >= 0) {
      const sid = LABEL_TO_SERVER[String(s.label ?? "").toLowerCase()] ?? "nation";
      const first = hindiAt === 0;
      if (!best || (first && !best.first)) best = { id: sid, first };
      if (first) break; // can't do better than Hindi-first
    }
  }

  const value: HindiProbe = {
    hasHindi: Boolean(best),
    hindiServerId: best?.id ?? null,
    hindiFirst: best?.first ?? false,
    servers: found,
  };
  cache.set(key, { at: Date.now(), value });
  return value;
}
