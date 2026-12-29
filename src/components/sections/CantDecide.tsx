"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Play, Info } from "lucide-react";
import type { MediaItem } from "@/types/tmdb";
import { IMG, getTitle, getYear } from "@/lib/tmdb/config";
import { CatMark } from "@/components/SplashScreen";
import { cn } from "@/lib/utils";

interface Props {
  items: MediaItem[];
}

export function CantDecide({ items }: Props) {
  const [filter, setFilter] = useState<"all" | "movie" | "tv">("all");
  const [cursor, setCursor] = useState(0);
  const [spinning, setSpinning] = useState(false);

  const pool = useMemo(() => {
    const unique = new Map<string, MediaItem>();
    for (const item of items) {
      if (!item?.poster_path) continue;
      const type = item.media_type === "tv" ? "tv" : "movie";
      if (filter !== "all" && type !== filter) continue;
      unique.set(`${type}-${item.id}`, item);
    }
    return [...unique.values()].slice(0, 20);
  }, [items, filter]);

  if (pool.length < 3) return null;

  const activeIdx = cursor % pool.length;
  const selected = pool[activeIdx];
  const selectedType = selected.media_type === "tv" ? "tv" : "movie";

  const pickForMe = () => {
    if (spinning) return;
    setSpinning(true);
    let steps = 0;
    const total = 10 + Math.floor(Math.random() * 8);
    const id = setInterval(() => {
      steps += 1;
      setCursor((c) => (c + 1 + Math.floor(Math.random() * 2)) % pool.length);
      if (steps >= total) {
        clearInterval(id);
        setSpinning(false);
      }
    }, 85);
  };

  const offsets = [-3, -2, -1, 0, 1, 2, 3];

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="py-14 md:py-20 overflow-hidden"
    >
      <div className="px-[var(--pad)] text-center flex flex-col items-center">
        <h2 className="text-[clamp(2rem,4vw,3.1rem)] font-extrabold text-white tracking-tight leading-tight">
          Can&apos;t decide?
        </h2>
        <p className="mt-2.5 text-[14.5px] text-[#8f8f98]">
          Let the cat pick something for you.
        </p>

        <div className="pill mt-6">
          {[
            { key: "all" as const, label: "Anything" },
            { key: "movie" as const, label: "Movies" },
            { key: "tv" as const, label: "Series" },
          ].map((opt) => {
            const active = filter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setFilter(opt.key);
                  setCursor(0);
                }}
                style={active ? { color: "#000000" } : undefined}
                className={cn(
                  "relative px-4 py-1.5 rounded-full text-xs font-semibold transition-colors isolate",
                  active ? "text-black" : "text-[#d2d2d7] hover:text-white"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="decide-glide"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white z-0"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* MoviGato curved fanned poster roulette */}
      <div className="relative mt-10 flex items-center justify-center gap-3 md:gap-4 px-4 h-[270px] sm:h-[310px] md:h-[340px]">
        {offsets.map((offset) => {
          const idx = (activeIdx + offset + pool.length) % pool.length;
          const item = pool[idx];
          const isCenter = offset === 0;
          const abs = Math.abs(offset);
          const poster = IMG.poster(item.poster_path, "w342");

          return (
            <motion.button
              key={`${offset}-${item.id}`}
              type="button"
              onClick={() => setCursor(idx)}
              animate={{
                y: abs * abs * 6,
                rotate: offset * 3.2,
                scale: isCenter ? (spinning ? 0.96 : 1.03) : 1,
              }}
              whileHover={{ scale: isCenter ? 1.06 : 1.04, y: isCenter ? -4 : abs * abs * 6 - 6 }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
              className={cn(
                "relative shrink-0 aspect-[2/3] rounded-[14px] overflow-hidden bg-[#111113]",
                isCenter
                  ? "w-[172px] sm:w-[196px] md:w-[214px] z-20 ring-[4px] ring-white shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
                  : abs === 1
                    ? "w-[138px] sm:w-[158px] md:w-[174px] z-10 opacity-75 hover:opacity-100"
                    : abs === 2
                      ? "hidden sm:block w-[124px] md:w-[144px] opacity-45 hover:opacity-80"
                      : "hidden lg:block w-[126px] opacity-22 hover:opacity-60"
              )}
              aria-label={`Select ${getTitle(item)}`}
            >
              {poster && (
                <Image
                  src={poster}
                  alt={getTitle(item)}
                  fill
                  sizes="220px"
                  className="object-cover"
                />
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Selected title + Pick for me pill with peeking CatMark */}
      <div className="mt-8 px-[var(--pad)] flex flex-col items-center gap-4 text-center">
        <motion.div key={selected.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <p className="text-base font-bold text-white">{getTitle(selected)}</p>
          <p className="text-xs text-[#8f8f98] mt-0.5">
            {getYear(selected) || "—"} · {selectedType === "tv" ? "Series" : "Movie"}
            {selected.vote_average > 0 ? ` · ★ ${selected.vote_average.toFixed(1)}` : ""}
          </p>
        </motion.div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <motion.button
            type="button"
            onClick={pickForMe}
            disabled={spinning}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            className="btn primary !h-12 !px-7 text-sm font-bold shadow-[0_14px_36px_rgba(255,255,255,0.14)]"
            style={{ color: "#000000" }}
          >
            <CatMark className={cn("w-7 h-auto text-black", spinning && "animate-bounce")} />
            {spinning ? "Picking..." : "Pick for me"}
          </motion.button>

          <Link href={`/watch/${selectedType}/${selected.id}`} className="btn !h-12 !px-5">
            <Play size={15} className="fill-current" /> Play
          </Link>

          <Link href={`/${selectedType}/${selected.id}`} className="btn round !w-12 !h-12" aria-label="Details">
            <Info size={16} />
          </Link>
        </div>
      </div>
    </motion.section>
  );
}
