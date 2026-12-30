import { Suspense } from "react";
import { data } from "@/lib/tmdb";
import type { CatalogSort } from "@/lib/catalog/justwatch";
import { CatalogHeader } from "@/components/CatalogHeader";
import { MediaGrid } from "@/components/MediaGrid";
import { Pagination } from "@/components/Pagination";

export const dynamic = "force-dynamic";

export default async function MoviesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; sort?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const key = (["popular", "top_rated", "upcoming", "now_playing", "south_hindi", "south_classics", "hindi_dubbed"].includes(sp.category || "") ? sp.category : "popular") as
    | "popular" | "top_rated" | "upcoming" | "now_playing" | "south_hindi" | "south_classics" | "hindi_dubbed";
  const sort = (["popular", "newest", "top_rated", "trending"].includes(sp.sort || "")
    ? sp.sort : key === "top_rated" ? "top_rated" : key === "upcoming" ? "newest" : "popular") as CatalogSort;
  const page = Math.max(1, Number(sp.page) || 1);
  const result = key === "south_hindi" || key === "south_classics"
    ? await data.southHindi(page, 30, key === "south_classics" ? "classics" : "movie")
    : key === "hindi_dubbed"
      ? await data.hindiDubbed(page, 30)
      : await data.browse("movie", key, page, sort);
  const titles: Record<string, string> = {
    popular: "Popular Movies", top_rated: "Top Rated Movies", upcoming: "Upcoming Movies", now_playing: "Now Playing",
    south_hindi: "South Hindi Movies", south_classics: "South Hindi Classics (1950–1995)", hindi_dubbed: "Hindi Dubbed Movies",
  };
  return (
    <div className="container-shell pt-32 pb-12 md:pt-36">
      <p className="section-kicker mb-3">{key === "south_hindi" ? "Hindi dubbed South cinema · 1950–2026" : key === "south_classics" ? "Evergreen Tamil / Telugu / Malayalam / Kannada · 1950–1995" : key === "hindi_dubbed" ? "English hits · Hindi dubbed on Orvix Nation" : "The big screen"}</p>
      <h1 className="font-display text-4xl md:text-5xl font-bold text-white tracking-tight mb-8">{titles[key]}</h1>
      <Suspense fallback={null}><CatalogHeader type="movie" /></Suspense>
      <div className="mt-6 text-xs text-[#8fa5c4]">{result.total_results.toLocaleString()} titles</div>
      <div className="mt-6"><MediaGrid items={result.results} type="movie" /></div>
      <Pagination pathname="/movie" params={sp} page={page} hasNext={result.hasNext} />
    </div>
  );
}
