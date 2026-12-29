"use client";

import { MediaCard } from "./MediaCard";
import type { MediaItem } from "@/types/tmdb";

export function MediaGrid({
  items,
  type,
  variant = "default",
}: {
  items: MediaItem[];
  type?: "movie" | "tv";
  variant?: "default" | "anime";
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5">
      {items.map((item, i) => (
        <MediaCard
          key={`${type || item.media_type || "m"}-${item.id}`}
          item={item}
          type={type || (item.media_type === "tv" ? "tv" : "movie")}
          index={i}
          variant={variant}
        />
      ))}
    </div>
  );
}
