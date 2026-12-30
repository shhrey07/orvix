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
      headers: { "User-Agent": "Mozilla/5.0" },
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
    });
    const text = await res.text();
    fetchInfo = { status: res.status, length: text.length, hasPlayer: text.includes("__BB_PLAYER__") };
  } catch (e) {
    fetchInfo = { error: e instanceof Error ? `${e.name}: ${e.message}` : String(e) };
  }

  const probe = await probeHindiDub(type, id).catch((e) => ({ error: String(e) }));
  return NextResponse.json({ type, id, fetchInfo, probe });
}
