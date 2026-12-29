import Link from "next/link";
import Image from "next/image";
import { Search as SearchIcon, X, Sparkles, SlidersHorizontal } from "lucide-react";
import { data } from "@/lib/tmdb";
import type { CatalogSort } from "@/lib/catalog/justwatch";
import { MediaGrid } from "@/components/MediaGrid";
import { Pagination } from "@/components/Pagination";
import { getTitle } from "@/lib/tmdb/config";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

function FilterLink({ active, href, children }: { active: boolean; href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn(
      "px-4 py-2 rounded-full text-sm font-semibold transition-all",
      active ? "bg-white text-black shadow-[0_8px_24px_rgba(0,0,0,0.35)]" : "text-[#a1a1a1] bg-white/[0.04] border border-white/[0.08] hover:text-white hover:bg-white/[0.06]"
    )}>{children}</Link>
  );
}

const SORT_LABELS: Record<CatalogSort, string> = {
  popular: "Most popular",
  newest: "Newest first",
  top_rated: "Top rated",
  trending: "Trending",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string; genre?: string; browse?: string; sort?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const type = (["all", "movie", "tv", "person"].includes(sp.type || "") ? sp.type : "all") as "all" | "movie" | "tv" | "person";
  const genres = await data.genres();
  const genreId = /^\d+$/.test(sp.genre || "") ? sp.genre! : "";
  const browse = sp.browse || "";
  const sort = (["popular", "newest", "top_rated", "trending"].includes(sp.sort || "")
    ? sp.sort : "popular") as CatalogSort;
  const page = Math.max(1, Number(sp.page) || 1);

  const withParams = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged: Record<string, string | undefined> = {
      q: q || undefined,
      type: type === "all" ? undefined : type,
      genre: genreId || undefined,
      browse: browse || undefined,
      sort: sort === "popular" ? undefined : sort,
      ...patch,
    };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    return `/search${p.toString() ? `?${p.toString()}` : ""}`;
  };

  let results: Awaited<ReturnType<typeof data.search>>;
  let heading = q ? `Results for "${q}"` : "Discover";
  let sub = "Search across movies, TV shows, people and genres.";

  if (genreId) {
    const effectiveType = type === "tv" ? "tv" : "movie";
    results = await data.byGenre(effectiveType, genreId, page, sort);
    const g = [...genres.movie, ...genres.tv].find((x) => String(x.id) === genreId);
    heading = `${g?.name || "Genre"} ${effectiveType === "tv" ? "Series" : "Movies"}`;
    sub = `Sorted by ${SORT_LABELS[sort].toLowerCase()} from the full catalog.`;
  } else if (browse === "trending" || browse === "upcoming") {
    results = browse === "trending"
      ? await data.trending(type === "tv" ? "tv" : type === "movie" ? "movie" : "all", "week")
      : await data.browse("movie", "upcoming", page, sort);
    heading = browse === "trending" ? "Trending this week" : "Upcoming releases";
    sub = browse === "trending" ? "The most popular movies and shows right now." : "Fresh films arriving soon.";
  } else if (q) {
    results = await data.search(q, type, page);
  } else {
    results = await data.trending("all", "week");
    heading = "Explore & Search";
    sub = "Find a film, series, actor or genre — or start with what's trending.";
  }

  const people = results.results.filter((i) => i.media_type === "person");
  const seen = new Set<string>();
  const filtered = results.results.filter((i) => {
    if (i.media_type === "person") return false;
    if (genreId || browse) return true;
    if (q && type !== "all" && type !== "person" && i.media_type && i.media_type !== type) return false;
    const key = `${i.media_type || "m"}-${i.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const genreList = type === "tv" ? genres.tv : type === "movie" ? genres.movie :
    [...genres.movie, ...genres.tv].filter((g, i, arr) => arr.findIndex((x) => x.name === g.name) === i);

  return (
    <div className="container-shell pt-32 pb-14 md:pt-36">
      <p className="section-kicker mb-3">Orvix catalog</p>
      <h1 className="font-display text-4xl md:text-5xl font-bold text-white tracking-tight">{heading}</h1>
      <p className="mt-3 text-[#a4b8d6] text-sm md:text-base">{sub}</p>

      {/* Search form */}
      <form action="/search" method="get" className="mt-8 glass rounded-2xl p-2 flex items-center gap-2 shadow-xl">
        <SearchIcon size={20} className="ml-3 text-[#7fb5ff] shrink-0" />
        <input
          name="q"
          defaultValue={q}
          placeholder="Search movies, TV shows, actors..."
          autoComplete="off"
          className="flex-1 h-12 bg-transparent text-white text-base placeholder:text-[#7387a6] focus:outline-none"
        />
        {type !== "all" && <input type="hidden" name="type" value={type} />}
        {genreId && <input type="hidden" name="genre" value={genreId} />}
        {sort !== "popular" && <input type="hidden" name="sort" value={sort} />}
        {q && <Link href={withParams({ q: undefined })} className="p-2 text-[#8fa5c4] hover:text-white" aria-label="Clear"><X size={18} /></Link>}
        <button type="submit" className="btn-primary !py-2.5 !px-5 rounded-xl">Search</button>
      </form>

      {/* Type filters */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <FilterLink active={type === "all" && !genreId} href={withParams({ type: undefined, genre: undefined, browse: undefined })}>All</FilterLink>
        <FilterLink active={type === "movie" && !genreId} href={withParams({ type: "movie", genre: undefined, browse: undefined })}>Movies</FilterLink>
        <FilterLink active={type === "tv" && !genreId} href={withParams({ type: "tv", genre: undefined, browse: undefined })}>TV Shows</FilterLink>
        <FilterLink active={type === "person"} href={withParams({ type: "person", genre: undefined, browse: undefined })}>People</FilterLink>
      </div>

      {/* Genre chips */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7d96b7] mr-1 flex items-center gap-1.5"><Sparkles size={12} /> Genres</span>
        <FilterLink active={!genreId} href={withParams({ genre: undefined })}>All genres</FilterLink>
        {genreList.map((g) => (
          <FilterLink
            key={`${g.id}-${g.name}`}
            active={genreId === String(g.id)}
            href={withParams({ genre: String(g.id), type: type === "tv" ? "tv" : "movie", browse: undefined })}
          >
            {g.name}
          </FilterLink>
        ))}
      </div>

      {/* Sort control */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#7d96b7]">
          <SlidersHorizontal size={12} /> Sort by
        </span>
        {(["popular", "newest", "top_rated"] as const).map((s) => (
          <FilterLink key={s} active={sort === s} href={withParams({ sort: s === "popular" ? undefined : s })}>
            {SORT_LABELS[s]}
          </FilterLink>
        ))}
      </div>

      {people.length > 0 && (
        <div className="mt-10">
          <p className="section-kicker mb-4">People</p>
          <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-3">
            {people.slice(0, 12).map((p) => (
              <Link key={p.id} href={`/person/${p.id}`} className="group shrink-0 w-[130px] md:w-[155px]">
                <div className="aspect-[2/3] rounded-2xl overflow-hidden bg-[#101a2e] border border-white/[0.08] group-hover:border-[#5ea9ff]/40 transition-all">
                  {p.profile_path && (
                    <Image src={p.profile_path} alt={getTitle(p)} fill sizes="160px" className="object-cover" />
                  )}
                </div>
                <p className="mt-2 text-sm font-semibold text-white truncate group-hover:text-[#8bc7ff]">{getTitle(p)}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="mt-10 flex items-center justify-between">
        <p className="text-sm text-[#8fa5c4]">{results.total_results.toLocaleString()} titles · Page {page}</p>
      </div>

      {filtered.length > 0 ? (
        <div className="mt-5">
          <MediaGrid items={filtered} />
          <Pagination pathname="/search" params={sp} page={page} hasNext={results.hasNext} />
        </div>
      ) : (
        <div className="mt-12 glass rounded-2xl p-12 text-center">
          <SearchIcon size={34} className="mx-auto text-[#6588b8] mb-4" />
          <h3 className="text-white text-xl font-semibold">No titles found</h3>
          <p className="mt-2 text-[#9fb2cf] text-sm">Try another keyword or explore the trending collection.</p>
          <Link href="/search" className="btn-secondary mt-6">Explore trending</Link>
        </div>
      )}
    </div>
  );
}
