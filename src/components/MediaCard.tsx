"use client";

import Link from "next/link";
import Image from "next/image";
import { Star, Play } from "lucide-react";
import { useState } from "react";
import type { MediaItem } from "@/types/tmdb";
import { IMG, getTitle, getYear } from "@/lib/tmdb/config";
import { cn } from "@/lib/utils";

interface Props {
  item: MediaItem;
  type?: "movie" | "tv";
  index?: number;
  size?: "default" | "large";
  variant?: "default" | "anime";
}

export function MediaCard({ item, type, variant = "default", size = "default" }: Props) {
  const [loaded, setLoaded] = useState(false);

  if (!item || !item.id) return null;

  const mediaType = type || (item.media_type === "tv" ? "tv" : "movie");
  const title = getTitle(item);
  const year = getYear(item);
  const poster = IMG.poster(item.poster_path, size === "large" ? "w500" : "w342");
  const rating = item.vote_average && item.vote_average > 0 ? item.vote_average.toFixed(1) : null;
  const href = `/${mediaType}/${item.id}`;
  const isAnime = variant === "anime";

  return (
    <Link href={href} className="group block min-w-0 outline-none" aria-label={`Open ${title}`}>
      <div className={cn(
        "relative w-full aspect-[2/3] overflow-hidden rounded-[12px] bg-[#111113] border transition-all duration-300 group-hover:border-white/25 group-hover:-translate-y-0.5 shadow-[0_12px_32px_rgba(0,0,0,0.45)]",
        item.dubbed ? "border-[#f59e0b]/40" : "border-white/[0.08]"
      )}>
        {poster ? (
          <Image
            src={poster}
            alt={title}
            fill
            sizes={
              size === "large"
                ? "(max-width:640px) 50vw, (max-width:1024px) 28vw, 18vw"
                : "(max-width:640px) 44vw, (max-width:1024px) 26vw, 15vw"
            }
            onLoad={() => setLoaded(true)}
            className={cn(
              "object-cover transition-all duration-500 ease-out group-hover:scale-105",
              loaded ? "opacity-100" : "opacity-0"
            )}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-[#111113] text-[#8f8f98] p-4">
            <Play size={28} />
            <span className="text-xs text-center line-clamp-2">{title}</span>
          </div>
        )}

        {/* Distinct dubbed poster badge for English titles with a Hindi dub */}
        {item.dubbed && (
          <span className="absolute top-2 left-2 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide bg-[#f59e0b] text-black shadow border border-[#fde68a]/60">
            HINDI DUB
          </span>
        )}

        {/* Hindi audio badge for South Indian titles */}
        {item.hindiDub && !item.dubbed && (
          <span className="absolute bottom-2 left-2 z-10 px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide bg-[#ff5b5b]/90 text-white backdrop-blur-sm border border-white/20 shadow">
            HINDI
          </span>
        )}

        {/* AniGato-style gold rating badge on anime variant */}
        {isAnime && rating && (
          <span className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-black/75 text-[#facc15] backdrop-blur-md border border-white/10">
            <Star size={10} className="fill-[#facc15] text-[#facc15]" />
            {rating}
          </span>
        )}

        {/* Subtle hover play button */}
        <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity duration-250 flex items-center justify-center">
          <span className="w-11 h-11 rounded-full bg-white text-black flex items-center justify-center shadow-2xl scale-75 group-hover:scale-100 transition-transform duration-300">
            <Play size={17} className="fill-black ml-0.5" />
          </span>
        </div>
      </div>

      {/* MoviGato clean caption underneath poster */}
      <div className="mt-2.5 px-0.5">
        <h3 className="text-[13.5px] font-semibold text-white/95 leading-snug line-clamp-1 group-hover:text-white transition-colors">
          {title}
        </h3>
        <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#8f8f98]">
          <span>{year || "—"}</span>
          <span>·</span>
          <span>{mediaType === "tv" ? "Series" : "Movie"}</span>
          {!isAnime && rating && (
            <>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5 text-[#d2d2d7]">
                <Star size={10} className="fill-[#d2d2d7] text-[#d2d2d7]" />
                {rating}
              </span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}
