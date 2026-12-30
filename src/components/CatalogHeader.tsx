"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

const categories = [
  { key: "popular", label: "Popular" },
  { key: "top_rated", label: "Top Rated" },
  { key: "upcoming", label: "Upcoming" },
  { key: "now_playing", label: "Now Playing" },
  { key: "south_hindi", label: "South Hindi" },
  { key: "south_classics", label: "South Classics" },
  { key: "hindi_dubbed", label: "Hindi Dub" },
];
const tvCategories = [
  { key: "popular", label: "Popular" },
  { key: "top_rated", label: "Top Rated" },
  { key: "on_the_air", label: "On the Air" },
  { key: "south_hindi", label: "South Hindi" },
  { key: "hindi_dubbed", label: "Hindi Dub" },
];

export function CatalogHeader({ type }: { type: "movie" | "tv" }) {
  const params = useSearchParams();
  const router = useRouter();
  const active = params.get("category") || "popular";
  const sort = params.get("sort") || "popular";
  const tabs = type === "movie" ? categories : tvCategories;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/${type}?category=${t.key}${sort !== "popular" ? `&sort=${sort}` : ""}`}
            className={cn(
              "px-4 py-2 rounded-full text-sm font-semibold transition-all",
              active === t.key
                ? "bg-white text-black shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
                : "text-[#a1a1a1] bg-white/[0.04] border border-white/[0.08] hover:text-white hover:bg-white/[0.06]"
            )}
          >
            {t.label}
          </Link>
        ))}
      </div>
      <label className="inline-flex items-center gap-2 h-9 px-3 rounded-full bg-white/[0.05] border border-white/10 text-xs text-[#9fb2cf]">
        <SlidersHorizontal size={13} className="text-[#7fb5ff]" />
        <span className="hidden sm:inline">Sort</span>
        <select
          aria-label="Sort titles"
          value={sort}
          onChange={(e) => {
            const q = new URLSearchParams({ category: active, sort: e.target.value });
            router.push(`/${type}?${q.toString()}`);
          }}
          className="bg-transparent text-white font-semibold cursor-pointer focus:outline-none"
        >
          <option value="popular" className="bg-[#0c1629]">Most popular</option>
          <option value="newest" className="bg-[#0c1629]">Newest first</option>
          <option value="top_rated" className="bg-[#0c1629]">Top rated</option>
          <option value="trending" className="bg-[#0c1629]">Trending</option>
        </select>
      </label>
    </div>
  );
}
