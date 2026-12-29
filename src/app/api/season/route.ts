import { NextResponse, type NextRequest } from "next/server";
import { data } from "@/lib/tmdb";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  const season = Number(req.nextUrl.searchParams.get("season") || 1);
  if (!id || !Number.isFinite(season) || season < 0) {
    return NextResponse.json({ error: "Invalid parameters" }, { status: 400 });
  }
  const result = await data.season(id, season);
  return NextResponse.json(result, { status: result ? 200 : 404 });
}
