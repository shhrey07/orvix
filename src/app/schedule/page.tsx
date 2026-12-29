import Link from "next/link";
import Image from "next/image";
import { data } from "@/lib/tmdb";
import { IMG, getTitle, getYear } from "@/lib/tmdb/config";
import type { MediaItem } from "@/types/tmdb";
import { cn } from "@/lib/utils";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  const [onTheAir, trendingTv] = await Promise.all([
    data.browse("tv", "on_the_air", 1, "popular"),
    data.trending("tv", "week"),
  ]);

  const airing = (onTheAir.results || [])
    .filter((i) => i.poster_path || i.backdrop_path)
    .slice(0, 7);
  const trending = (trendingTv.results || [])
    .filter((i) => i.poster_path || i.backdrop_path)
    .slice(0, 10);

  const today = DAYS[new Date().getDay()];

  return (
    <div className="container-shell pt-32 pb-16 md:pt-36">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div>
          <p className="section-kicker mb-3">Schedule</p>
          <h1 className="font-display text-4xl md:text-5xl font-bold text-white tracking-tight">Airing today</h1>
          <p className="mt-3 text-[#a4b8d6] text-sm md:text-base">
            Series and anime releasing new episodes today — {today}. Never miss an episode.
          </p>
        </div>
        <Link href="/tv?category=on_the_air" className="btn-secondary !h-9 !px-4 text-xs">
          All on the air <span className="ml-1">→</span>
        </Link>
      </div>

      {/* Airing today carousel */}
      <section className="mb-16">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="section-kicker mb-2">New episodes today</p>
            <h2 className="section-title">{today} releases</h2>
          </div>
        </div>
        {airing.length > 0 ? (
          <div className="relative">
            <div className="flex gap-5 md:gap-6 overflow-x-auto hide-scrollbar pb-6 snap-x snap-mandatory">
              {airing.map((item) => {
                const airDate = item.first_air_date || item.release_date || "";
                const day = airDate ? DAYS[new Date(airDate).getDay()] : today;
                return (
                  <Link
                    key={item.id}
                    href={`/tv/${item.id}`}
                    className="snap-start shrink-0 w-48 md:w-60 group relative"
                  >
                    <div className="absolute -top-3 left-3 px-2.5 py-1 rounded-full bg-white text-black text-[10px] font-bold uppercase tracking-wider shadow-lg z-20">
                      {day}
                    </div>
                    <div className="relative aspect-video rounded-[14px] overflow-hidden border border-white/[0.1] bg-[#111113] group-hover:border-white/30 transition-all">
                      {item.backdrop_path && (
                        <Image
                          src={IMG.backdrop(item.backdrop_path, "w780")!}
                          alt={getTitle(item)}
                          fill
                          sizes="200px"
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                      <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                        <div className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center text-[#060607] shadow-lg opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="text-[9px] font-bold">▶</span>
                        </div>
                      </div>
                    </div>
                    <h3 className="mt-3 text-white font-semibold text-sm line-clamp-2 leading-snug group-hover:text-white transition-colors">
                      {getTitle(item)}
                    </h3>
                    <p className="text-xs text-[#8f8f98]">
                      {getYear(item) || "—"} · TV Series
                    </p>
                  </Link>
                );
              })}
            </div>
            <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#060607] to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#060607] to-transparent" />
          </div>
        ) : (
          <div className="glass rounded-2xl p-10 text-center">
            <p className="text-[#94a3b8] text-sm">No new episodes scheduled today. Check back tomorrow.</p>
          </div>
        )}
      </section>

      {/* Trending this week (series) */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="section-kicker mb-2">Trending this week</p>
            <h2 className="section-title">Popular series & anime</h2>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
          {trending.map((item) => (
            <Link
              key={item.id}
              href={`/tv/${item.id}`}
              className="group block"
            >
              <div className="relative aspect-[2/3] rounded-[12px] overflow-hidden border border-white/[0.08] bg-[#111113] group-hover:border-white/30 group-hover:shadow-[0_20px_40px_rgba(0,0,0,0.45)] transition-all duration-300">
                {item.poster_path && (
                  <Image
                    src={IMG.poster(item.poster_path, "w500")!}
                    alt={getTitle(item)}
                    fill
                    sizes="(max-width: 1024px) 25vw, 16vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-transparent to-black/60" />
                <div className="absolute bottom-2 left-2 right-2 flex justify-between">
                  {item.vote_average > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-black/60 text-[10px] font-bold text-white border border-white/20">
                      {item.vote_average.toFixed(1)}
                    </span>
                  )}
                </div>
              </div>
              <h3 className="mt-2 text-white font-semibold text-sm line-clamp-2 leading-snug group-hover:text-[#5ea9ff] transition-colors">
                {getTitle(item)}
              </h3>
              <p className="text-xs text-[#94a3b8]">{getYear(item) || "—"}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
