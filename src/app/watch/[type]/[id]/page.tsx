import { notFound } from "next/navigation";
import { data } from "@/lib/tmdb";
import { getTitle } from "@/lib/tmdb/config";
import { WatchPlayer } from "@/components/WatchPlayer";
import { probeHindiDub } from "@/lib/streams/bingeProbe";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ type: string; id: string }> }) {
  const { type, id } = await params;
  if (type !== "movie" && type !== "tv") return { title: "Watch" };
  const detail = await data.detail(type, id);
  return { title: `Watch ${detail ? getTitle(detail) : "Title"}` };
}

export default async function WatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ type: string; id: string }>;
  searchParams: Promise<{ s?: string; e?: string; t?: string; resume?: string; server?: string }>;
}) {
  const { type, id } = await params;
  if (type !== "movie" && type !== "tv") notFound();
  const sp = await searchParams;
  const seasonNumber = Math.max(1, Number(sp.s) || 1);
  const [detail, initialSeason] = await Promise.all([
    data.detail(type, id),
    type === "tv" ? data.season(id, seasonNumber) : Promise.resolve(null),
  ]);
  if (!detail) notFound();

  // Verify a Hindi track really exists before offering the dub servers.
  const probe = detail.hindiDub ? await probeHindiDub(type, id).catch(() => null) : null;
  const hindiAvailable = probe ? probe.hasHindi : null;

  return (
    <WatchPlayer
      detail={detail}
      type={type}
      initialSeason={initialSeason}
      initialSeasonNumber={seasonNumber}
      initialEpisodeNumber={Math.max(1, Number(sp.e) || 1)}
      initialLang={detail.hindiDub ? "hin" : "en"}
      initialServer={sp.server}
      hindiAvailable={hindiAvailable}
      hindiServerId={probe?.hindiServerId ?? null}
      initialResume={Math.max(0, Math.floor(Number(sp.t) || 0))}
      autoResume={sp.resume === "1"}
    />
  );
}
