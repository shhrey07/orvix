import Link from "next/link";
import { BookOpen } from "lucide-react";
import { data } from "@/lib/tmdb";
import type { CatalogSort } from "@/lib/catalog/justwatch";
import { Hero } from "@/components/Hero";
import { TopTen } from "@/components/sections/TopTen";
import { MediaRow } from "@/components/MediaRow";
import { MediaGrid } from "@/components/MediaGrid";
import { ContinueWatching } from "@/components/ContinueWatching";
import { Pagination } from "@/components/Pagination";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "AniOrvix — Anime & Manga",
  description: "Explore trending anime series, films, and top-rated animation on AniOrvix.",
};

const VALID_SORTS = new Set(["popular", "newest", "top_rated", "trending"]);

export default async function AnimePage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const sort = (VALID_SORTS.has(sp.sort || "") ? sp.sort : "popular") as CatalogSort;
  const page = Math.max(1, Number(sp.page) || 1);

  const [shows, movies, topShows, newestShows] = await Promise.all([
    data.anime("tv", page, sort),
    data.anime("movie", page, sort),
    page === 1 ? data.anime("tv", 1, "top_rated") : Promise.resolve({ results: [] }),
    page === 1 ? data.anime("tv", 1, "newest") : Promise.resolve({ results: [] }),
  ]);

  const seen = new Set<string>();
  const merged = [...shows.results, ...movies.results].filter((item) => {
    const key = `${item.media_type}:${item.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  if (sort === "newest") {
    merged.sort((a, b) =>
      (b.release_date || b.first_air_date || "").localeCompare(a.release_date || a.first_air_date || "")
    );
  } else if (sort === "top_rated") {
    merged.sort((a, b) => b.vote_average - a.vote_average);
  } else {
    merged.sort((a, b) => b.popularity - a.popularity);
  }

  const result = {
    page,
    results: merged.slice(0, 30),
    total_pages: Math.max(shows.total_pages, movies.total_pages),
    total_results: shows.total_results + movies.total_results,
    hasNext: shows.hasNext || movies.hasNext,
  };

  const heroItems = merged.filter((i) => i.backdrop_path).slice(0, 8);
  const topTenItems = merged.slice(0, 10);

  const SORTS = [
    { key: "popular", label: "Most popular" },
    { key: "newest", label: "Newest first" },
    { key: "top_rated", label: "Top rated" },
  ];

  return (
    <div className="pb-16 bg-black min-h-screen">
      {/* AniGato-style Hero with bottom Spotlight strip */}
      {page === 1 && heroItems.length > 0 && (
        <Hero
          items={heroItems}
          badge="AniOrvix · アニオルヴィクス"
          variant="anime"
        />
      )}

      <div className={cn(page === 1 && heroItems.length > 0 ? "pt-4" : "pt-28")}>
        {page === 1 && <ContinueWatching />}

        {/* AniGato Top 10 This Week with outlined numerals & gold ★ badges */}
        {page === 1 && topTenItems.length > 0 && (
          <TopTen
            kicker="Trending"
            title="Top 10 This Week"
            items={topTenItems}
            variant="anime"
          />
        )}

        {/* AniGato-style carousels */}
        {page === 1 && topShows.results.length > 0 && (
          <MediaRow
            kicker="Critically acclaimed"
            title="You Might Also Like"
            items={topShows.results.slice(0, 16)}
            type="tv"
            variant="anime"
          />
        )}

        {page === 1 && newestShows.results.length > 0 && (
          <MediaRow
            kicker="Just released"
            title="Popular This Season"
            items={newestShows.results.slice(0, 16)}
            type="tv"
            variant="anime"
          />
        )}

        {page === 1 && movies.results.length > 0 && (
          <MediaRow
            kicker="Feature films"
            title="Anime Movies"
            items={movies.results.slice(0, 16)}
            type="movie"
            variant="anime"
          />
        )}

        {/* Full sortable AniOrvix catalog */}
        <section className="px-[var(--pad)] pt-10 md:pt-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#ffb8d4] mb-1.5">
                AniOrvix Catalog
              </p>
              <h2 className="text-[clamp(1.35rem,2vw,1.9rem)] font-extrabold text-white tracking-tight">
                All Anime &amp; Animation
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {SORTS.map((s) => (
                <Link
                  key={s.key}
                  href={`/anime?sort=${s.key}`}
                  className={cn(
                    "px-4 py-2 rounded-full text-xs font-semibold transition-all",
                    sort === s.key
                      ? "bg-white text-black"
                      : "bg-white/[0.06] text-[#d2d2d7] border border-white/10 hover:bg-white/[0.12] hover:text-white"
                  )}
                >
                  {s.label}
                </Link>
              ))}
              <Link
                href="/manga"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#ffb8d4]/15 text-[#ffb8d4] border border-[#ffb8d4]/30 hover:bg-[#ffb8d4]/25 transition-all"
              >
                <BookOpen size={14} /> Manga
              </Link>
            </div>
          </div>

          <MediaGrid items={result.results} variant="anime" />

          <div className="mt-10">
            <Pagination
              page={result.page}
              hasNext={result.hasNext}
              pathname="/anime"
              params={{ sort }}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
