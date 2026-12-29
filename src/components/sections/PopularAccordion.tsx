"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Play, Plus, Star } from "lucide-react";
import type { MediaItem } from "@/types/tmdb";
import { IMG, getTitle, getYear } from "@/lib/tmdb/config";
import { cn } from "@/lib/utils";

interface Props {
  weekItems: MediaItem[];
  todayItems?: MediaItem[];
  allTimeItems?: MediaItem[];
}

export function PopularAccordion({ weekItems, todayItems, allTimeItems }: Props) {
  const [tab, setTab] = useState<"week" | "today" | "all">("week");
  const [activeIdx, setActiveIdx] = useState(0);

  const list =
    tab === "today" && todayItems?.length
      ? todayItems
      : tab === "all" && allTimeItems?.length
        ? allTimeItems
        : weekItems;

  const slides = list.filter((i) => i.backdrop_path || i.poster_path).slice(0, 9);
  if (!slides.length) return null;

  const safeIdx = activeIdx < slides.length ? activeIdx : 0;

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="py-6 md:py-9 px-[var(--pad)]"
    >
      <div className="flex flex-wrap items-center gap-4 mb-5">
        <h2 className="text-[clamp(1.35rem,2vw,1.9rem)] font-extrabold text-white tracking-tight leading-none">
          Popular
        </h2>
        <div className="pill">
          {[
            { key: "week" as const, label: "Week" },
            { key: "today" as const, label: "Today" },
            { key: "all" as const, label: "All time" },
          ].map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setTab(t.key);
                  setActiveIdx(0);
                }}
                style={active ? { color: "#000000" } : undefined}
                className={cn(
                  "relative px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap isolate",
                  active ? "text-black" : "text-[#d2d2d7] hover:text-white"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="popular-glide"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white z-0"
                  />
                )}
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop horizontal accordion matching MoviGato */}
      <div className="hidden md:flex gap-2.5 h-[430px] lg:h-[470px]">
        {slides.map((item, idx) => {
          const isActive = idx === safeIdx;
          const title = getTitle(item);
          const mediaType = item.media_type === "tv" ? "tv" : "movie";
          const backdrop = IMG.backdrop(item.backdrop_path, "w1280");
          const poster = IMG.poster(item.poster_path, "w500");
          const year = getYear(item);
          const rating = item.vote_average && item.vote_average > 0 ? item.vote_average.toFixed(1) : null;

          return (
            <div
              key={`${tab}-${item.id}`}
              onClick={() => setActiveIdx(idx)}
              onMouseEnter={() => setActiveIdx(idx)}
              className={cn(
                "relative h-full rounded-[16px] overflow-hidden cursor-pointer border border-white/[0.1] bg-[#111113] transition-[flex-grow,width,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                isActive ? "flex-[1_1_0%] min-w-[380px] border-white/25" : "w-[54px] lg:w-[64px] shrink-0 hover:border-white/30"
              )}
            >
              {isActive ? (
                <>
                  {(backdrop || poster) && (
                    <motion.div
                      key={`bg-${item.id}`}
                      initial={{ scale: 1.06, opacity: 0.7 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-0"
                    >
                      <Image
                        src={(backdrop || poster)!}
                        alt={title}
                        fill
                        sizes="(max-width:1280px) 60vw, 800px"
                        className="object-cover"
                      />
                    </motion.div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#060607]/95 via-[#060607]/35 to-transparent" />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#060607]/80 via-transparent to-transparent" />
                  <motion.div
                    key={`copy-${item.id}`}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-x-0 bottom-0 p-7 lg:p-8 flex flex-col gap-3"
                  >
                    <h3 className="text-2xl lg:text-[2rem] font-extrabold text-white tracking-tight leading-tight line-clamp-2 max-w-xl">
                      {title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2.5 text-sm text-white/85">
                      {rating && (
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Star size={13} className="fill-white text-white" />
                          {rating}
                        </span>
                      )}
                      {year && (
                        <>
                          <span className="text-white/40">·</span>
                          <span>{year}</span>
                        </>
                      )}
                      <span className="text-white/40">·</span>
                      <span>{mediaType === "tv" ? "Series" : "Movie"}</span>
                    </div>
                    <div className="flex items-center gap-2.5 pt-1">
                      <Link
                        href={`/watch/${mediaType}/${item.id}`}
                        className="btn primary !h-11 !px-6"
                        style={{ color: "#000000" }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Play size={15} className="fill-current" /> Play
                      </Link>
                      <Link
                        href={`/${mediaType}/${item.id}`}
                        className="btn round !w-11 !h-11"
                        aria-label={`Open ${title}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Plus size={18} />
                      </Link>
                    </div>
                  </motion.div>
                </>
              ) : (
                <>
                  {(poster || backdrop) && (
                    <Image
                      src={(poster || backdrop)!}
                      alt={title}
                      fill
                      sizes="100px"
                      className="object-cover opacity-55 transition-all duration-300 hover:opacity-85 hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/30" />
                  <div className="absolute inset-0 flex items-end justify-center pb-5">
                    <span
                      className="text-[12.5px] font-semibold text-white/90 tracking-wide whitespace-nowrap overflow-hidden text-ellipsis max-h-[300px]"
                      style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                    >
                      {title}
                    </span>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Mobile horizontal fallback */}
      <div className="md:hidden flex gap-3.5 overflow-x-auto hide-scrollbar snap-x snap-mandatory">
        {slides.slice(0, 6).map((item) => {
          const title = getTitle(item);
          const mediaType = item.media_type === "tv" ? "tv" : "movie";
          const poster = IMG.poster(item.poster_path, "w342");
          return (
            <Link
              key={item.id}
              href={`/${mediaType}/${item.id}`}
              className="shrink-0 w-[260px] snap-start relative aspect-[16/10] rounded-[14px] overflow-hidden border border-white/10 bg-[#111113]"
            >
              {poster && <Image src={poster} alt={title} fill sizes="260px" className="object-cover" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
              <span className="absolute bottom-3 left-3 right-3 text-sm font-bold text-white line-clamp-1">
                {title}
              </span>
            </Link>
          );
        })}
      </div>
    </motion.section>
  );
}
