import { NextResponse } from "next/server";
import { probeHindiDub } from "@/lib/streams/bingeProbe";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const type = (url.searchParams.get("type") === "tv" ? "tv" : "movie") as "movie" | "tv";
  const id = url.searchParams.get("id") || "579974";

  // Raw reachability check to the embed host from this runtime.
  let fetchInfo: Record<string, unknown> = {};
  try {
    const res = await fetch(`https://bingeapi.st/embed/${type}/${id}?servers=81`, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
    });
    const text = await res.text();
    fetchInfo = {
      status: res.status,
      length: text.length,
      hasKArray: text.includes("k=["),
      hasTicketLabel: text.includes("ticket"),
      hasCloudflare: /just a moment|cf-browser-verification|challenge-platform/i.test(text),
      head: text.slice(0, 160),
    };
  } catch (e) {
    fetchInfo = { error: e instanceof Error ? `${e.name}: ${e.message}` : String(e) };
  }

  const probe = await probeHindiDub(type, id).catch((e) => ({ error: String(e) }));
  return NextResponse.json({ type, id, fetchInfo, probe });
}
