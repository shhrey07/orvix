"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Play, X, RotateCcw, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import type { ProgressItem } from "@/lib/supabase/types";
import { IMG } from "@/lib/tmdb/config";
import {
  PROGRESS_EVENT,
  clearProgressEverywhere,
  formatClock,
  loadMergedProgress,
  resumeHref,
} from "@/lib/progress/local";

export function ContinueWatching() {
  const [items, setItems] = useState<ProgressItem[]>([]);
  const [ready, setReady] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    const rows = await loadMergedProgress();
    setItems(rows.slice(0, 10));
    setReady(true);
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener(PROGRESS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  const dismiss = (row: ProgressItem) => {
    setItems((prev) => prev.filter((x) => x.id !== row.id));
    clearProgressEverywhere(row.media_type, row.media_id, row.season, row.episode);
  };

  const scroll = (direction: number) => {
    if (!scrollRef.current) return;
    const scrollAmount = scrollRef.current.clientWidth * 0.75;
    scrollRef.current.scrollBy({
      left: direction * scrollAmount,
      behavior: "smooth",
    });
  };

  if (!ready || !items.length) return null;

  return (
    <section className="py-8 md:py-12">
      <div className="container-shell">
        <div className="flex items-end justify-between mb-6">
          <div>
            <p className="section-kicker mb-2">Pick up where you left off</p>
            <h2 className="section-title">Continue watching</h2>
          </div>
          <div className="hidden md:flex items-center gap-2">
            <button
              onClick={() => scroll(-1)}
              aria-label="Scroll left"
              className="w-10 h-10 rounded-full bg-white/[0.05] border border-white/10 text-white flex items-center justify-center hover:bg-white/[0.12] transition-all"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={() => scroll(1)}
              aria-label="Scroll right"
              className="w-10 h-10 rounded-full bg-white/[0.05] border border-white/10 text-white flex items-center justify-center hover:bg-white/[0.12] transition-all"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div className="relative">
          <div
            ref={scrollRef}
            className="flex gap-4 md:gap-5 overflow-x-auto hide-scrollbar scroll-smooth pb-4"
          >
            {items.map((row, index) => {
              const left = Math.max(0, row.duration - row.position);
              const backdrop = IMG.backdrop(row.backdrop_path, "w780");
              const poster = IMG.poster(row.poster_path, "w342");

              return (
                <motion.div
                  key={row.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.08 }}
                  className="group relative shrink-0 w-[280px] sm:w-[320px]"
                >
                  <Link
                    href={resumeHref(row)}
                    className="block relative aspect-video rounded-2xl overflow-hidden border border-white/[0.08] bg-[#0a0a0a] hover:border-white/20 hover:shadow-[0_20px_60px_rgba(0,0,0,0.5)] transition-all duration-300"
                  >
                    {/* Backdrop/Poster Image */}
                    {backdrop ? (
                      <Image
                        src={backdrop}
                        alt={row.title}
                        fill
                        sizes="320px"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : poster ? (
                      <Image
                        src={poster}
                        alt={row.title}
                        fill
                        sizes="320px"
                        className="object-cover opacity-70"
                      />
                    ) : null}

                    {/* Dark gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

                    {/* Exact resume badge */}
                    <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-sm border border-white/15 text-[11px] font-bold text-white">
                      <RotateCcw size={11} />
                      Resume from {formatClock(row.position)}
                    </div>

                    {/* Play button (center, on hover) */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="w-14 h-14 rounded-full bg-white text-black flex items-center justify-center shadow-2xl transform scale-90 group-hover:scale-100 transition-transform duration-300">
                        <Play size={20} className="fill-current ml-0.5" />
                      </div>
                    </div>

                    {/* Content info */}
                    <div className="absolute left-3 right-3 bottom-3">
                      <h3 className="text-base font-bold text-white leading-tight mb-1">
                        {row.title}
                      </h3>

                      {/* Episode info for TV */}
                      {row.media_type === "tv" && row.season && row.episode && (
                        <p className="text-xs text-[#b7c9e2] font-semibold mb-1.5">
                          Season {row.season} · Episode {row.episode}
                        </p>
                      )}

                      {/* Time remaining */}
                      <div className="flex items-center gap-2 text-[11px] text-[#8f9bb3] mb-2">
                        <Clock size={11} />
                        <span>
                          {left > 0 ? `${formatClock(left)} left` : "Almost finished"}
                          {row.percent >= 1 && ` · ${Math.round(row.percent)}%`}
                        </span>
                      </div>

                      {/* Progress bar */}
                      <div className="h-1 rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-white to-gray-300 shadow-[0_0_8px_rgba(255,255,255,0.3)]"
                          style={{ width: `${Math.min(100, Math.max(0, row.percent))}%` }}
                        />
                      </div>
                    </div>
                  </Link>

                  {/* Remove button */}
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      dismiss(row);
                    }}
                    aria-label={`Remove ${row.title} from continue watching`}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/70 backdrop-blur-sm border border-white/15 text-white/70 hover:text-white hover:bg-black/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                  >
                    <X size={15} />
                  </button>
                </motion.div>
              );
            })}
          </div>

          {/* Edge fade gradients */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-[#050505] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-[#050505] to-transparent" />
        </div>
      </div>
    </section>
  );
}