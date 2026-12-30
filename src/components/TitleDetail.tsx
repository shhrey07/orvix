import Image from "next/image";
import Link from "next/link";
import { Star, Calendar, Clock, Tv, Globe, ArrowLeft } from "lucide-react";
import type { MediaDetail } from "@/types/tmdb";
import { IMG, getTitle, formatRuntime } from "@/lib/tmdb/config";
import { formatDate, cn } from "@/lib/utils";
import { TitleActions } from "./TitleActions";
import { MediaRow } from "./MediaRow";
import { WhereToWatch } from "./WhereToWatch";
import { CastRail } from "./CastRail";

export function TitleDetail({
  detail,
  type,
  hindiAvailable = null,
}: {
  detail: MediaDetail;
  type: "movie" | "tv";
  /** true = verified Hindi track, false = none, null = unknown. */
  hindiAvailable?: boolean | null;
}) {
  // Only advertise the Hindi dub when it actually exists on the servers.
  const showHindi = Boolean(detail.hindiDub) && hindiAvailable !== false;
  const showDub = Boolean(detail.dubbed) && hindiAvailable !== false;
  const title = getTitle(detail);
  const backdrop = IMG.backdrop(detail.backdrop_path, "original");
  const poster = IMG.poster(detail.poster_path, "w500");
  const trailer =
    detail.videos?.results?.find((v) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser")) ||
    detail.videos?.results?.find((v) => v.site === "YouTube");
  const cast = (detail.credits?.cast || []).slice(0, 14);
  const runtime =
    type === "movie"
      ? formatRuntime(detail.runtime)
      : detail.episode_run_time?.[0]
        ? `${detail.episode_run_time[0]}m`
        : null;
  const year = (detail.release_date || detail.first_air_date || "").slice(0, 4);
  const certification =
    type === "movie"
      ? detail.release_dates?.results?.find((r) => r.iso_3166_1 === "US")?.release_dates?.find((r) => r.certification)?.certification
      : detail.content_ratings?.results?.find((r) => r.iso_3166_1 === "US")?.rating;

  return (
    <div className="pb-12 bg-[#060607]">
      {/* Backdrop */}
      <div className="relative min-h-[72svh] md:min-h-[80svh] flex items-end overflow-hidden">
        {backdrop && (
          <Image src={backdrop} alt={title} fill priority sizes="100vw" className="object-cover object-[50%_22%]" />
        )}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(to top, #060607 2%, rgba(6,6,7,0.78) 20%, rgba(6,6,7,0.22) 48%, transparent 68%), linear-gradient(to right, rgba(6,6,7,0.88), rgba(6,6,7,0.45) 38%, transparent 70%), linear-gradient(rgba(6,6,7,0.52), transparent 18%)",
          }}
        />

        <div className="px-[var(--pad)] w-full relative z-10 pt-28 pb-10 md:pb-14">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-[#d2d2d7] hover:text-white transition-colors mb-8"
          >
            <ArrowLeft size={16} /> Back to browse
          </Link>

          <div className="grid md:grid-cols-12 gap-8 lg:gap-12 items-end">
            <div className="hidden md:block md:col-span-3 lg:col-span-3 max-w-[260px]">
              <div className={cn(
                "relative aspect-[2/3] rounded-[18px] overflow-hidden bg-[#111113] shadow-[0_30px_70px_rgba(0,0,0,0.65)]",
                showDub ? "border-2 border-[#f59e0b]/70" : "border border-white/15"
              )}>
                {poster && (
                  <Image
                    src={poster}
                    alt={title}
                    fill
                    sizes="(max-width:1024px) 28vw, 22vw"
                    className="object-cover"
                    priority
                  />
                )}
                {showDub && (
                  <span className="absolute top-0 inset-x-0 z-10 py-2 text-center text-[11px] font-extrabold uppercase tracking-[0.16em] bg-[#f59e0b] text-black shadow">
                    Hindi Dubbed
                  </span>
                )}
                {showHindi && !showDub && (
                  <span className="absolute top-0 inset-x-0 z-10 py-2 text-center text-[11px] font-extrabold uppercase tracking-[0.16em] bg-[#ff5b5b] text-white shadow">
                    Hindi Audio
                  </span>
                )}
              </div>
            </div>

            <div className="md:col-span-9 lg:col-span-9">
              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <span className="pill !px-3.5 !py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                  {type === "tv" ? "TV Series" : "Movie"}
                </span>
                {certification && (
                  <span className="px-2.5 py-1 rounded-md text-[11px] font-bold border border-white/20 text-white/90 bg-black/50">
                    {certification}
                  </span>
                )}
                {detail.status && <span className="text-xs text-[#8f8f98]">{detail.status}</span>}
              </div>

              <h1 className="text-[clamp(2.1rem,5.5vw,4.4rem)] font-black leading-[0.98] tracking-[-0.03em] text-white text-balance">
                {title}
              </h1>
              {detail.tagline && <p className="mt-3 text-[#d2d2d7]/80 italic text-sm md:text-base">{detail.tagline}</p>}

              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#d2d2d7]">
                {detail.vote_average > 0 && (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <Star size={15} className="text-white fill-white" /> {detail.vote_average.toFixed(1)}
                    <span className="text-[#8f8f98] font-normal">/ 10</span>
                  </span>
                )}
                {year && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={14} className="text-[#8f8f98]" /> {year}
                  </span>
                )}
                {runtime && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={14} className="text-[#8f8f98]" /> {runtime}
                  </span>
                )}
                {type === "tv" && detail.number_of_seasons && (
                  <span className="inline-flex items-center gap-1.5">
                    <Tv size={14} className="text-[#8f8f98]" /> {detail.number_of_seasons}{" "}
                    {detail.number_of_seasons === 1 ? "Season" : "Seasons"}
                  </span>
                )}
                {detail.original_language && (
                  <span className="inline-flex items-center gap-1.5 uppercase text-xs">
                    <Globe size={14} className="text-[#8f8f98]" /> {detail.original_language}
                  </span>
                )}
                {showDub && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide bg-[#f59e0b]/15 text-[#fcd34d] border border-[#f59e0b]/40">
                    Hindi Dub Available
                  </span>
                )}
                {showHindi && !showDub && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide bg-[#ff5b5b]/15 text-[#ff8f8f] border border-[#ff5b5b]/30">
                    Hindi Audio
                  </span>
                )}
              </div>

              {detail.genres?.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {detail.genres.map((g) => (
                    <Link
                      key={g.id}
                      href={`/search?genre=${g.id}&type=${type}`}
                      className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#d2d2d7] bg-white/[0.06] border border-white/10 hover:bg-white/[0.14] hover:text-white transition-all"
                    >
                      {g.name}
                    </Link>
                  ))}
                </div>
              )}

              <p className="mt-6 max-w-3xl text-[0.98rem] md:text-base leading-7 text-[#d2d2d7]/90">
                {detail.overview || "No overview available for this title."}
              </p>

              <div className="mt-8">
                <TitleActions type={type} item={{ ...detail, media_type: type }} trailerKey={trailer?.key} />
              </div>

              {showHindi && (
                <div className="mt-5 rounded-[16px] border border-white/10 bg-white/[0.04] p-4 max-w-2xl">
                  <p className="text-[11px] uppercase tracking-widest text-[#8f8f98] mb-3">
                    Choose your audio — English & Hindi both available
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {showDub ? (
                      <>
                        <Link
                          href={`/watch/${type}/${detail.id}`}
                          className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-white/[0.08] border border-white/15 hover:bg-white/[0.15] transition-colors"
                        >
                          English · Original
                        </Link>
                        <Link
                          href={`/watch/${type}/${detail.id}?server=nation`}
                          className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-black bg-[#f59e0b] hover:bg-[#fbbf24] transition-colors"
                        >
                          Hindi Dub · Orvix Nation
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          href={`/watch/${type}/${detail.id}?server=nation`}
                          className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white bg-[#ff5b5b] hover:bg-[#ff7373] transition-colors"
                        >
                          Hindi · Orvix Nation
                        </Link>
                        <Link
                          href={`/watch/${type}/${detail.id}?server=vega`}
                          className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-white/[0.08] border border-white/15 hover:bg-white/[0.15] transition-colors"
                        >
                          English · Original
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Animated Cast & crew with real TVmaze / Wikipedia portraits */}
      {cast.length > 0 && <CastRail cast={cast} />}

      {/* Details card */}
      <section className="px-[var(--pad)] pt-10">
        <div className="rounded-[20px] bg-[#111113] border border-white/[0.09] p-6 md:p-8 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#8f8f98] mb-1.5">Release</p>
            <p className="text-white font-semibold text-sm">{formatDate(detail.release_date || detail.first_air_date) || "—"}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-[#8f8f98] mb-1.5">Original title</p>
            <p className="text-white font-semibold text-sm line-clamp-2">{detail.original_title || detail.original_name || title}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-[#8f8f98] mb-1.5">Genres</p>
            <p className="text-white font-semibold text-sm">{detail.genres?.slice(0, 3).map((g) => g.name).join(", ") || "—"}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-[#8f8f98] mb-1.5">Popularity</p>
            <p className="text-white font-semibold text-sm">{Math.round(detail.popularity || 0)}</p>
          </div>
        </div>
      </section>

      {/* Watch by providers */}
      <section className="px-[var(--pad)] pt-8">
        <WhereToWatch results={detail["watch/providers"]?.results || {}} type={type} id={detail.id} />
      </section>

      {(detail.similar?.results?.length ?? 0) > 0 && (
        <div className="pt-6">
          <MediaRow kicker="If you liked this" title="More like this" items={detail.similar!.results} type={type} />
        </div>
      )}
      {(detail.recommendations?.results?.length ?? 0) > 0 && (
        <div className="pt-2">
          <MediaRow kicker="Curated for you" title="You might also enjoy" items={detail.recommendations!.results} type={type} />
        </div>
      )}
    </div>
  );
}
