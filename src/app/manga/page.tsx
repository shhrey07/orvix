import Link from "next/link";
import { Search as SearchIcon, Sparkles, SlidersHorizontal } from "lucide-react";
import { data } from "@/lib/tmdb";
import { MediaGrid } from "@/components/MediaGrid";
import { Pagination } from "@/components/Pagination";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

function FilterLink({ active, href, children }: { active: boolean; href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn(
      "px-4 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap",
      active ? "bg-white text-black shadow-[0_8px_24px_rgba(0,0,0,0.3)]" : "text-[#a1a1a1] bg-white/[0.04] border border-white/[0.08] hover:text-white hover:bg-white/[0.06]"
    )}>{children}</Link>
  );
}

const SORTS = [
  { key: "popular", label: "Most popular" },
  { key: "newest", label: "Newest first" },
  { key: "top_rated", label: "Top rated" },
];

const STATUSES = [
  { key: "", label: "All status" },
  { key: "returning", label: "Ongoing" },
  { key: "ended", label: "Completed" },
];

export default async function MangaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string; page?: string; status?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const sort = (["popular", "newest", "top_rated"].includes(sp.sort || "") ? sp.sort : "popular") as "popular" | "newest" | "top_rated";
  const page = Math.max(1, Number(sp.page) || 1);
  const status = sp.status || "";

  // Manga catalogue uses animation/anime titles from TMDB
  const result = await data.byGenre("tv", "16", page, sort);

  const SORT_LABELS: Record<string, string> = {
    popular: "Most popular",
    newest: "Newest first",
    top_rated: "Top rated",
  };

  const withParams = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged: Record<string, string | undefined> = {
      q: q || undefined,
      sort: sort === "popular" ? undefined : sort,
      status: status || undefined,
      ...patch,
    };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    return `/manga${p.toString() ? `?${p.toString()}` : ""}`;
  };

  return (
    <div className="container-shell pt-32 pb-16 md:pt-36">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div>
          <p className="section-kicker mb-3">Manga</p>
          <h1 className="font-display text-4xl md:text-5xl font-bold text-white tracking-tight">Manga</h1>
          <p className="mt-3 text-[#a1a1a1] text-sm md:text-base">
            Discover manga series — ongoing, completed and popular titles from the catalogue.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {SORTS.map((s) => (
            <Link
              key={s.key}
              href={`/manga?sort=${s.key === "popular" ? "" : s.key}${status ? `&status=${status}` : ""}`}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap",
                sort === s.key
                  ? "bg-white text-black shadow-[0_8px_24px_rgba(0,0,0,0.3)]"
                  : "text-[#a1a1a1] bg-white/[0.04] border border-white/[0.08] hover:text-white hover:bg-white/[0.06]"
              )}
            >
              {s.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-6 text-xs text-[#686868]">{result.total_results.toLocaleString()} titles</div>

      {/* Search form */}
      <form action="/manga" method="get" className="mt-8 glass rounded-2xl p-2 flex items-center gap-2 shadow-xl">
        <SearchIcon size={20} className="ml-3 text-[#686868]" />
        <input
          name="q"
          defaultValue={q}
          placeholder="Search manga titles..."
          autoComplete="off"
          className="flex-1 h-12 bg-transparent text-white text-base placeholder:text-[#686868] focus:outline-none"
        />
        {sort !== "popular" && <input type="hidden" name="sort" value={sort} />}
        {status && <input type="hidden" name="status" value={status} />}
        {q && <Link href={withParams({ q: undefined })} className="p-2 text-[#686868] hover:text-white" aria-label="Clear"><Sparkles size={18} /></Link>}
        <button type="submit" className="btn-primary !py-2.5 !px-5 rounded-xl">Search</button>
      </form>

      {/* Status filters */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {STATUSES.map((s) => (
          <FilterLink
            key={s.key}
            active={status === s.key}
            href={withParams({ status: s.key === "" ? undefined : s.key, sort: undefined })}
          >
            {s.label}
          </FilterLink>
        ))}
      </div>

      {/* Sort control */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#686868]">
          <SlidersHorizontal size={12} /> Sort by
        </span>
        {(["popular", "newest", "top_rated"] as const).map((s) => (
          <FilterLink key={s} active={sort === s} href={withParams({ sort: s === "popular" ? undefined : s, status: undefined })}>
            {SORT_LABELS[s]}
          </FilterLink>
        ))}
      </div>

      <div className="mt-10 flex items-center justify-between">
        <p className="text-sm text-[#686868]">{result.total_results.toLocaleString()} titles · Page {page}</p>
      </div>

      {result.results.length > 0 ? (
        <div className="mt-5">
          <MediaGrid items={result.results} type="tv" />
          <Pagination pathname="/manga" params={sp} page={page} hasNext={result.hasNext} />
        </div>
      ) : (
        <div className="glass rounded-2xl p-12 text-center mt-9">
          <SearchIcon size={34} className="mx-auto text-[#686868] mb-4" />
          <h3 className="text-white text-xl font-semibold">No manga found</h3>
          <p className="mt-2 text-[#a1a1a1] text-sm">Try another keyword or browse the popular catalogue.</p>
          <Link href="/manga" className="btn-secondary mt-6">Browse manga <span className="ml-1">→</span></Link>
        </div>
      )}
    </div>
  );
}
