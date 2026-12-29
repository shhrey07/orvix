import Link from "next/link";
import Image from "next/image";
import { Sparkles, SlidersHorizontal, BadgeCheck, Clapperboard, Tv2, LayoutGrid } from "lucide-react";
import { data } from "@/lib/tmdb";
import type { CatalogSort } from "@/lib/catalog/justwatch";
import { MediaGrid } from "@/components/MediaGrid";
import { Pagination } from "@/components/Pagination";
import { cn } from "@/lib/utils";
import { IMG } from "@/lib/tmdb/config";

export const dynamic = "force-dynamic";

const TINTS: Record<string, string> = {
  Netflix: "#E50914", "Prime Video": "#00A8E1", "JioHotstar": "#7B2FF7",
  "HBO Max": "#8B5CF6", "Disney+": "#113CCF", "Hulu": "#1CE783",
  "Apple TV+": "#e5e7eb", "Crunchyroll": "#F47521",
  "Paramount+": "#0064FF", "Peacock": "#FACC15", "MUBI": "#E7C94B",
  "Tubi": "#E5A800", "Zee5": "#C026D3", "SonyLIV": "#2563EB",
};

const SORTS: { key: CatalogSort; label: string }[] = [
  { key: "newest", label: "Newest first" },
  { key: "popular", label: "Most popular" },
  { key: "top_rated", label: "Highest rated" },
];

const TYPES: { key: "all" | "movie" | "tv"; label: string; icon: typeof LayoutGrid }[] = [
  { key: "all", label: "All", icon: LayoutGrid },
  { key: "movie", label: "Movies", icon: Clapperboard },
  { key: "tv", label: "TV Shows", icon: Tv2 },
];

export default async function ProvidersPage({
  searchParams,
}: {
  searchParams: Promise<{ provider?: string; type?: string; sort?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const type: "all" | "movie" | "tv" = sp.type === "movie" || sp.type === "tv" ? sp.type : "all";
  const provider = /^\d+$/.test(sp.provider || "") ? sp.provider! : "";
  const sort = (["popular", "newest", "top_rated"].includes(sp.sort || "") ? sp.sort : "newest") as CatalogSort;
  const page = Math.max(1, Number(sp.page) || 1);

  const list = await data.providerList("movie");
  const result = provider ? await data.discoverByProvider(type, provider, page, sort) : null;
  const selected = list.find((p) => String(p.provider_id) === provider);

  const hrefFor = (pid: string | number | "", overrides: Record<string, string> = {}) => {
    const q = new URLSearchParams({ type, sort, ...overrides });
    if (pid) q.set("provider", String(pid));
    return `/providers?${q.toString()}`;
  };

  const typeLabel = type === "all" ? "Movies & TV Shows" : type === "movie" ? "Movies" : "TV Shows";

  return (
    <div className="container-shell pt-32 pb-16 md:pt-36">
      <p className="section-kicker mb-3">Watch by provider</p>
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-4xl md:text-5xl font-bold text-white tracking-tight">Browse by platform</h1>
          <p className="mt-3 text-[#a4b8d6] text-sm md:text-base max-w-2xl">
            Pick Netflix, Prime Video, HBO Max, Disney+, JioHotstar, Crunchyroll, Hulu, Apple TV+ and more — see only what&apos;s actually available there, newest releases first.
          </p>
        </div>
        <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white/[0.05] border border-white/10 self-start">
          {TYPES.map((t) => (
            <Link
              key={t.key}
              href={hrefFor(provider, { type: t.key })}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all",
                type === t.key
                  ? "bg-gradient-to-r from-[#4e9fff] to-[#2f6fff] text-white shadow-[0_6px_20px_rgba(46,111,255,0.3)]"
                  : "text-[#a7bbd9] hover:text-white"
              )}
            >
              <t.icon size={14} /> {t.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Platform chips */}
      <div className="mt-9 flex gap-3 overflow-x-auto hide-scrollbar pb-3">
        <Link
          href={hrefFor("", { provider: "" })}
          className={cn(
            "shrink-0 px-4 py-2.5 rounded-full text-xs font-bold transition-all border",
            !provider ? "bg-gradient-to-r from-[#4e9fff] to-[#2f6fff] text-white border-[#7fc0ff]/50" : "text-[#a9bfdd] bg-white/[0.04] border-white/10 hover:text-white"
          )}
        >
          All platforms
        </Link>
        {list.map((p) => {
          const active = String(p.provider_id) === provider;
          const tint = TINTS[p.provider_name] || "#4e9fff";
          return (
            <Link
              key={p.provider_id}
              href={hrefFor(p.provider_id)}
              className={cn(
                "shrink-0 inline-flex items-center gap-2.5 px-3 py-2 rounded-full text-xs font-semibold transition-all border",
                active
                  ? "bg-[#5ea9ff]/18 text-white border-[#5ea9ff]/55 shadow-[0_6px_20px_rgba(46,111,255,0.25)]"
                  : "text-[#b8cce5] bg-white/[0.04] border-white/10 hover:bg-white/[0.08] hover:text-white"
              )}
            >
              <span
                className="w-7 h-7 rounded-md overflow-hidden flex items-center justify-center text-[9px] font-black text-white shadow-inner bg-white/10"
                style={{ background: p.logo_path ? undefined : `linear-gradient(135deg, ${tint}, ${tint}88)` }}
              >
                {p.logo_path ? (
                  <Image src={IMG.logo(p.logo_path)!} alt="" width={28} height={28} className="w-full h-full object-cover" />
                ) : (
                  p.provider_name.replace("Amazon Prime Video", "Prime").replace("Disney Plus", "D+").replace("Apple TV", "TV+").slice(0, 3)
                )}
              </span>
              {p.provider_name}
            </Link>
          );
        })}
      </div>

      {result ? (
        <div className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-[#7fc0ff]" />
              <h2 className="section-title">{selected?.provider_name || "Platform"} · {typeLabel}</h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400"><BadgeCheck size={13} /> 4K / HD</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#7d96b7]"><SlidersHorizontal size={12} /> Sort</span>
              {SORTS.map((s) => (
                <Link
                  key={s.key}
                  href={hrefFor(provider, { sort: s.key })}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-semibold transition-all border",
                    sort === s.key ? "bg-[#5ea9ff]/20 text-[#cbe3ff] border-[#5ea9ff]/45" : "text-[#9db3d0] bg-white/[0.04] border-white/10 hover:text-white"
                  )}
                >
                  {s.label}
                </Link>
              ))}
            </div>
          </div>
          <p className="text-xs text-[#8fa5c4] mb-5">{result.total_results.toLocaleString()} titles · Page {page}</p>
          {result.results.length ? (
            <>
              <MediaGrid items={result.results} type={type === "all" ? undefined : type} />
              <Pagination pathname="/providers" params={sp} page={page} hasNext={result.hasNext} />
            </>
          ) : (
            <div className="glass rounded-2xl p-10 text-center text-sm text-[#9fb2cf]">
              No titles listed for this platform yet. Try another platform or sort order.
            </div>
          )}
        </div>
      ) : (
        <div className="mt-10 glass rounded-2xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div>
            <h2 className="text-xl font-bold text-white">Pick a platform to see what&apos;s available</h2>
            <p className="mt-2 text-sm text-[#9fb2cf]">Choose a streaming service above — or filter by Movies / TV Shows — and we&apos;ll show you its real catalog, newest titles first.</p>
          </div>
          {list[0] && <Link href={hrefFor(list[0].provider_id)} className="btn-primary shrink-0">Explore {list[0].provider_name}</Link>}
        </div>
      )}
    </div>
  );
}
