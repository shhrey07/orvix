"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MediaCard } from "@/components/MediaCard";
import type { MediaItem } from "@/types/tmdb";
import { cn } from "@/lib/utils";

interface Props {
  movies: MediaItem[];
  series: MediaItem[];
}

export function TrendingRow({ movies, series }: Props) {
  const [tab, setTab] = useState<"movie" | "tv">("movie");
  const scroller = useRef<HTMLDivElement>(null);

  const items = tab === "movie" ? movies : series;
  if (!movies.length && !series.length) return null;

  const scroll = (dir: number) => {
    scroller.current?.scrollBy({ left: dir * scroller.current.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="py-6 md:py-9"
    >
      <div className="px-[var(--pad)]">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-4">
            <h2 className="text-[clamp(1.35rem,2vw,1.9rem)] font-extrabold text-white tracking-tight leading-none">
              Trending
            </h2>
            <div className="pill">
              {(["movie", "tv"] as const).map((key) => {
                const active = tab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    style={active ? { color: "#000000" } : undefined}
                    className={cn(
                      "relative px-4 py-1.5 rounded-full text-xs font-semibold transition-colors isolate",
                      active ? "text-black" : "text-[#d2d2d7] hover:text-white"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="trending-glide"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-white z-0"
                      />
                    )}
                    <span className="relative z-10">{key === "movie" ? "Movies" : "Series"}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={tab === "movie" ? "/movie?category=popular" : "/tv?category=popular"}
              className="hidden sm:inline-flex items-center gap-1 text-[13px] font-medium text-[#8f8f98] hover:text-white transition-colors mr-1.5"
            >
              View all <ChevronRight size={14} />
            </Link>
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
      </div>

      <motion.div
        key={tab}
        ref={scroller}
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        className="flex gap-4 overflow-x-auto hide-scrollbar scroll-smooth px-[var(--pad)] py-1 snap-x snap-mandatory"
      >
        {items.map((item, i) => (
          <div key={`${tab}-${item.id}`} className="snap-start shrink-0 w-[144px] sm:w-[168px] lg:w-[188px]">
            <MediaCard item={item} type={tab} index={i} />
          </div>
        ))}
      </motion.div>
    </motion.section>
  );
}
