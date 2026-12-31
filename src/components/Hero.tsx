"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AudioLines, Play, Plus, Star, Info, ChevronRight } from "lucide-react";
import type { MediaItem } from "@/types/tmdb";
import { IMG, getTitle, getYear, formatRuntime } from "@/lib/tmdb/config";
import { cn } from "@/lib/utils";

export function Hero({
  items,
  badge,
  variant = "default",
}: {
  items: MediaItem[];
  badge?: string;
  variant?: "default" | "anime";
}) {
  const slides = items.filter((i) => i.backdrop_path).slice(0, 8);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % slides.length), 7000);
    return () => clearInterval(t);
  }, [slides.length]);

  if (!slides.length) return null;

  const isAnime = variant === "anime";
  const current = slides[index];
  const upcoming = Array.from({ length: Math.min(3, slides.length - 1) }, (_, offset) => {
    return slides[(index + 1 + offset) % slides.length];
  });
  const mediaType = current.media_type === "tv" ? "tv" : "movie";
  const runtime =
    formatRuntime(current.media_type === "movie" ? (current as { runtime?: number }).runtime : undefined) ||
    (current.media_type === "tv" ? "Series" : "Movie");
  const progress = slides.length > 1 ? ((index + 1) / slides.length) * 100 : 100;

  return (
    <section
      className={cn(
        "relative w-full overflow-hidden",
        isAnime ? "min-h-[680px] h-[94svh] max-h-[960px] bg-black" : "min-h-[620px] h-[96svh] max-h-[1040px] bg-[#060607]"
      )}
    >
      {/* Full-bleed Backdrop Stage */}
      <div className="absolute inset-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            {IMG.backdrop(current.backdrop_path, "original") && (
              <Image
                src={IMG.backdrop(current.backdrop_path, "original")!}
                alt=""
                fill
                priority
                className="object-cover object-[50%_22%]"
                sizes="100vw"
              />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Exact MoviGato triple-layer cinema shade */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isAnime
              ? "linear-gradient(to top, #000 3%, rgba(0,0,0,0.82) 22%, rgba(0,0,0,0.22) 50%, transparent 72%), linear-gradient(to right, rgba(0,0,0,0.84), rgba(0,0,0,0.42) 38%, transparent 68%), linear-gradient(rgba(0,0,0,0.5), transparent 18%)"
              : "linear-gradient(to top, #060607 2%, rgba(6,6,7,0.78) 18%, rgba(6,6,7,0.2) 44%, transparent 64%), linear-gradient(to right, rgba(6,6,7,0.82), rgba(6,6,7,0.38) 36%, transparent 64%), linear-gradient(rgba(6,6,7,0.52), transparent 18%)",
          }}
        />
      </div>

      {/* Content Layer */}
      <div
        className={cn(
          "relative z-10 h-full px-[var(--pad)] flex flex-col justify-end",
          isAnime ? "pb-8 md:pb-10" : "pb-[clamp(76px,12vh,132px)]"
        )}
      >
        <div className="flex items-end justify-between gap-8 lg:gap-12">
          {/* Left Copy Block */}
          <div key={current.id} className="max-w-[540px] space-y-4">
            {badge && (
              <span
                className={cn(
                  "inline-flex items-center gap-2 px-3 py-1 rounded-full backdrop-blur-md border text-[11px] font-semibold uppercase tracking-[0.14em]",
                  isAnime
                    ? "bg-[#ffb8d4]/15 border-[#ffb8d4]/30 text-[#ffd6e6]"
                    : "bg-white/10 border-white/15 text-white/90"
                )}
              >
                <Play size={10} className="fill-current" />
                {badge}
              </span>
            )}

            {current.hindiDub && (
              <span className="inline-flex items-center gap-2 rounded-full border border-[#fde68a] bg-[#fbbf24] px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#17110a] shadow-lg">
                <AudioLines size={15} strokeWidth={2.6} /> Hindi Dub Available
              </span>
            )}

            <h1 className="text-[clamp(2.1rem,5vw,4.15rem)] font-black text-white leading-[0.98] tracking-tight">
              {getTitle(current)}
            </h1>

            <div className="flex flex-wrap items-center gap-2.5 text-sm text-white/90">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Star
                  size={14}
                  className={isAnime ? "text-[#facc15] fill-[#facc15]" : "text-white fill-white"}
                />
                {current.vote_average ? current.vote_average.toFixed(1) : "—"}
              </span>
              <span className="text-white/40">·</span>
              <span className="font-medium">{getYear(current) || "—"}</span>
              <span className="text-white/40">·</span>
              <span className="font-medium">{current.media_type === "tv" ? "Series" : "Movie"}</span>
              {runtime !== "Movie" && runtime !== "Series" && (
                <>
                  <span className="text-white/40">·</span>
                  <span className="text-white/75">{runtime}</span>
                </>
              )}
            </div>

            {current.overview && (
              <p className="text-[14.5px] text-white/78 leading-relaxed line-clamp-3 max-w-[490px]">
                {current.overview}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href={`/watch/${mediaType}/${current.id}`} className="btn primary">
                <Play size={16} className="fill-current" />
                Play
              </Link>
              <Link href={`/${mediaType}/${current.id}`} className="btn">
                <Info size={16} />
                Details
              </Link>
              <Link
                href={`/${mediaType}/${current.id}`}
                className={cn(isAnime ? "btn" : "btn round")}
                aria-label={`Add ${getTitle(current)} to My List`}
              >
                <Plus size={17} />
                {isAnime && <span>My List</span>}
              </Link>
            </div>
          </div>

          {/* MoviGato Right-Bottom Upcoming Deck (Orvix mode only) */}
          {!isAnime && upcoming.length > 0 && (
            <div className="hidden lg:flex flex-col gap-4 shrink-0">
              <div className="flex items-end gap-3.5">
                {upcoming.map((item, i) => {
                  const poster = IMG.poster(item.poster_path, "w342");
                  const targetIdx = (index + 1 + i) % slides.length;
                  return (
                    <button
                      key={`${item.id}-${i}`}
                      type="button"
                      onClick={() => setIndex(targetIdx)}
                      className="group relative w-[124px] xl:w-[152px] aspect-[2/2.85] rounded-[14px] overflow-hidden bg-[#111113] border border-white/15 hover:border-white shadow-[0_18px_40px_rgba(0,0,0,0.55)] transition-all duration-300 text-left hover:-translate-y-1"
                      aria-label={`Show ${getTitle(item)}`}
                    >
                      {poster && (
                        <Image
                          src={poster}
                          alt={getTitle(item)}
                          fill
                          sizes="160px"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                      <span className="absolute left-3 right-3 bottom-2.5 text-[12px] font-semibold text-white leading-tight line-clamp-2">
                        {getTitle(item)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 w-full">
                <span className="text-xs font-bold tabular-nums text-white">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="relative flex-1 h-[2px] bg-white/20 rounded-full overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-white rounded-full transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <span className="text-xs font-medium tabular-nums text-white/55">
                  {String(slides.length).padStart(2, "0")}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* AniGato-style bottom horizontal Spotlight strip (AniOrvix mode) */}
        {isAnime && slides.length > 1 && (
          <div className="mt-8 pt-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-bold text-white flex items-center gap-2">
                Featured Anime
                <span className="text-xs font-medium text-white/50">{slides.length}</span>
              </p>
              <button
                type="button"
                onClick={() => setIndex((i) => (i + 1) % slides.length)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all"
                aria-label="Next featured anime"
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <div className="flex gap-3.5 overflow-x-auto hide-scrollbar pb-1">
              {slides.slice(0, 6).map((item, i) => {
                const active = i === index;
                const thumb = IMG.backdrop(item.backdrop_path, "w780") || IMG.poster(item.poster_path, "w500");
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    className={cn(
                      "group relative shrink-0 w-[200px] sm:w-[228px] aspect-video rounded-[12px] overflow-hidden border transition-all duration-300 text-left",
                      active
                        ? "border-[#ffb8d4] ring-1 ring-[#ffb8d4]/60 shadow-[0_12px_32px_rgba(255,184,212,0.18)]"
                        : "border-white/10 opacity-75 hover:opacity-100 hover:border-white/30"
                    )}
                  >
                    {thumb && (
                      <Image
                        src={thumb}
                        alt={getTitle(item)}
                        fill
                        sizes="240px"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-bold text-white/90">
                      {i + 1}
                    </span>
                    <div className="absolute left-2.5 right-2.5 bottom-2 flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-white line-clamp-1">
                        {getTitle(item)}
                      </span>
                      {item.vote_average > 0 && (
                        <span className="text-[10px] font-bold text-[#facc15] shrink-0">
                          ★ {item.vote_average.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
