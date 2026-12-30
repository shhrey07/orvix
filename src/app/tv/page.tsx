import { Suspense } from "react";
import { data } from "@/lib/tmdb";
import type { CatalogSort } from "@/lib/catalog/justwatch";
import { CatalogHeader } from "@/components/CatalogHeader";
import { MediaGrid } from "@/components/MediaGrid";
import { Pagination } from "@/components/Pagination";

export const dynamic = "force-dynamic";

export default async function TvPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; sort?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const key = (["popular", "top_rated", "on_the_air", "south_hindi", "hindi_dubbed"].includes(sp.category || "") ? sp.category : "popular") as
    | "popular" | "top_rated" | "on_the_air" | "south_hindi" | "hindi_dubbed";
  const sort = (["popular", "newest", "top_rated", "trending"].includes(sp.sort || "")
    ? sp.sort : key === "top_rated" ? "top_rated" : "popular") as CatalogSort;
  const page = Math.max(1, Number(sp.page) || 1);
  const result = key === "south_hindi"
    ? await data.southHindi(page, 30, "tv")
    : key === "hindi_dubbed"
      ? await data.hindiDubbed(page, 30, "tv")
      : await data.browse("tv", key, page, sort);
  const titles: Record<string, string> = {
    popular: "Popular TV Shows", top_rated: "Top Rated TV Shows", on_the_air: "On the Air",
    south_hindi: "South Hindi Series", hindi_dubbed: "Hindi Dubbed Series",
  };
  return (
    <div className="container-shell pt-32 pb-12 md:pt-36">
      <p className="section-kicker mb-3">{key === "south_hindi" ? "Hindi dubbed South series" : key === "hindi_dubbed" ? "English series · Hindi dubbed on Orvix Nation" : "Series to binge"}</p>
      <h1 className="font-display text-4xl md:text-5xl font-bold text-white tracking-tight mb-8">{titles[key]}</h1>
      <Suspense fallback={null}><CatalogHeader type="tv" /></Suspense>
      <div className="mt-6 text-xs text-[#8fa5c4]">{result.total_results.toLocaleString()} titles</div>
      <div className="mt-6"><MediaGrid items={result.results} type="tv" /></div>
      <Pagination pathname="/tv" params={sp} page={page} hasNext={result.hasNext} />
    </div>
  );
}
