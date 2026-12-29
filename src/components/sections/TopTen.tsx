"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Play, Star } from "lucide-react";
import type { MediaItem } from "@/types/tmdb";
import { IMG, getTitle, getYear } from "@/lib/tmdb/config";
import { cn } from "@/lib/utils";

interface Props {
  items: MediaItem[];
  weeklyItems?: MediaItem[];
  title?: string;
  kicker?: string;
  variant?: "default" | "anime";
}

export function TopTen({
  items,
  weeklyItems,
  title = "Top 10",
  kicker,
  variant = "default",
}: Props) {
  const [tab, setTab] = useState<"today" | "week">("today");
  const scroller = useRef<HTMLDivElement>(null);

  const source = tab === "week" && weeklyItems?.length ? weeklyItems : items;
  const topItems = source.slice(0, 10);

  if (!topItems.length) return null;

  const isAnime = variant === "anime";

  const scroll = (dir: number) => {
    scroller.current?.scrollBy({ left: dir * scroller.current.clientWidth * 0.78, behavior: "smooth" });
  };

  return (
    <section className="py-6 md:py-9">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: "some" }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="px-[var(--pad)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              {kicker && (
                <p
                  className={cn(
                    "text-[11px] font-bold uppercase tracking-[0.2em] mb-1",
                    isAnime ? "text-[#ffb8d4]" : "text-[#8f8f98]"
                  )}
                >
                  {kicker}
                </p>
              )}
              <h2 className="text-[clamp(1.35rem,2vw,1.9rem)] font-extrabold text-white tracking-tight leading-none">
                {title}
              </h2>
            </div>

            {weeklyItems && weeklyItems.length > 0 && (
              <div className="pill">
                {(["today", "week"] as const).map((key) => {
                  const active = tab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTab(key)}
                      style={active ? { color: "#000000" } : undefined}
                      className={cn(
                        "relative px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap isolate",
                        active ? "text-black" : "text-[#d2d2d7] hover:text-white"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="top10-glide"
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-white z-0"
                        />
                      )}
                      <span className="relative z-10">{key === "today" ? "Today" : "This week"}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-2">
            <button
              onClick={() => scroll(-1)}
              aria-label="Scroll left"
              className="w-9 h-9 rounded-full bg-white/[0.06] border border-white/10 text-white flex items-center justify-center hover:bg-white/[0.14] transition-all active:scale-95"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => scroll(1)}
              aria-label="Scroll right"
              className="w-9 h-9 rounded-full bg-white/[0.06] border border-white/10 text-white flex items-center justify-center hover:bg-white/[0.14] transition-all active:scale-95"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </motion.div>

      <div
        ref={scroller}
        className="flex gap-5 md:gap-7 overflow-x-auto hide-scrollbar scroll-smooth px-[var(--pad)] py-2 snap-x snap-mandatory"
      >
        {topItems.map((item, index) => {
          const itemTitle = getTitle(item);
          const poster = IMG.poster(item.poster_path, "w342");
          const mediaType = item.media_type === "tv" ? "tv" : "movie";
          const year = getYear(item);
          const rating = item.vote_average && item.vote_average > 0 ? item.vote_average.toFixed(1) : null;

          return (
            <motion.div
              key={`${tab}-${item.id}`}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{
                duration: 0.5,
                delay: Math.min(index * 0.05, 0.4),
                ease: [0.22, 1, 0.36, 1],
              }}
              className="shrink-0 snap-start"
            >
              <Link
                href={`/${mediaType}/${item.id}`}
                className="group relative flex items-end pl-9 sm:pl-12 md:pl-14"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute left-0 bottom-8 z-0 font-black leading-[0.8] tracking-tighter transition-transform duration-500 ease-[cubic-bezier(0.34,1.5,0.5,1)] group-hover:-translate-x-2"
                  style={
                    isAnime
                      ? {
                          fontSize: "clamp(108px, 11vw, 152px)",
                          color: "transparent",
                          WebkitTextStroke: "2px rgba(255,255,255,0.28)",
                        }
                      : {
                          fontSize: "clamp(112px, 11.5vw, 160px)",
                          color: "rgba(255,255,255,0.22)",
                        }
                  }
                >
                  {index + 1}
                </span>

                <div className="relative z-10 w-[138px] sm:w-[158px] md:w-[172px]">
                  <div className="relative w-full aspect-[2/3] rounded-[12px] overflow-hidden bg-[#111113] border border-white/[0.1] group-hover:border-white/30 group-hover:-translate-y-1 transition-all duration-300 shadow-[0_14px_38px_rgba(0,0,0,0.65)]">
                    {poster && (
                      <Image
                        src={poster}
                        alt={itemTitle}
                        fill
                        sizes="180px"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}

                    {isAnime && rating && (
                      <span className="absolute top-2 left-2 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-black/75 text-[#facc15] backdrop-blur-md border border-white/10">
                        <Star size={10} className="fill-[#facc15] text-[#facc15]" />
                        {rating}
                      </span>
                    )}

                    <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity duration-250 flex items-center justify-center">
                      <span className="w-11 h-11 rounded-full bg-white text-black flex items-center justify-center shadow-2xl scale-75 group-hover:scale-100 transition-transform duration-300">
                        <Play size={17} className="fill-black ml-0.5" />
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 px-0.5">
                    <h3 className="text-[13px] font-semibold text-white/95 line-clamp-1">
                      {itemTitle}
                    </h3>
                    <p className="text-[11.5px] text-[#8f8f98] mt-0.5">
                      {year || "—"} · {mediaType === "tv" ? "Series" : "Movie"}
                    </p>
                  </div>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
