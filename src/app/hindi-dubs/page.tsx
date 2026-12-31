import Link from "next/link";
import { AudioLines, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { HDHubCard } from "@/components/HDHubCard";
import { getHDHubCandidates } from "@/lib/catalog/hdhub4uIndex";

const PAGE_SIZE = 30;
const releaseYear = (title: string) => {
  const start = title.indexOf("(");
  const value = start >= 0 ? title.slice(start + 1, start + 5) : "";
  return (value.startsWith("19") || value.startsWith("20")) && /^[0-9]{4}$/.test(value) ? Number(value) : 0;
};
const prettyCategory = (value: string) => value.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

export default async function HindiDubsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; category?: string }>;
}) {
  const params = await searchParams;
  const all = (await getHDHubCandidates()).slice().sort((a, b) => releaseYear(b.title) - releaseYear(a.title) || a.title.localeCompare(b.title));
  const query = (params.q || "").trim().toLowerCase();
  const categories = [...new Set(all.flatMap((item) => item.categories))].sort();
  const category = categories.includes(params.category || "") ? params.category! : "";
  const filtered = all.filter((item) => {
    const matchesQuery = !query || item.title.toLowerCase().includes(query);
    const matchesCategory = !category || item.categories.includes(category);
    return matchesQuery && matchesCategory;
  });
  const verifiedOrvixCount = new Set(filtered.flatMap((item) => item.tmdb ? [`${item.tmdb.media_type}:${item.tmdb.id}`] : [])).size;
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.max(1, Math.min(pageCount, Number.parseInt(params.page || "1", 10) || 1));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pageHref = (target: number) => {
    const next = new URLSearchParams();
    if (query) next.set("q", params.q || "");
    if (category) next.set("category", category);
    if (target > 1) next.set("page", String(target));
    const suffix = next.toString();
    return `/hindi-dubs${suffix ? `?${suffix}` : ""}`;
  };

  return (
    <main className="min-h-screen pt-28 pb-16">
      <div className="container-shell space-y-8">
        <header className="rounded-[24px] border border-[#f59e0b]/25 bg-gradient-to-br from-[#3b2609]/55 via-[#15120d] to-[#0a0a0c] p-6 md:p-9">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#fde68a]/70 bg-[#fbbf24] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#17110a]">
            <AudioLines size={14} /> Hindi audio listings
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-white md:text-5xl">Hindi Dubbed Movies &amp; Series</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-[#c7c3bb] md:text-base">
            Browse Hindi-audio releases listed by HDHub4u. Open any listing inside Orvix; if Orvix has a
            server-verified Hindi track for that title, you get a <strong>Play Hindi on Orvix</strong> button.
            Titles that are not verified yet stay in the catalog with a source link instead of being hidden.
          </p>
        </header>

        <form action="/hindi-dubs" className="grid gap-3 rounded-2xl border border-white/10 bg-[#111113] p-4 sm:grid-cols-[1fr_auto_auto] sm:items-center">
          <label className="relative block">
            <span className="sr-only">Search Hindi dub titles</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8f8f98]" />
            <input
              name="q"
              defaultValue={params.q || ""}
              placeholder="Search movies and series..."
              className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.05] pl-10 pr-3 text-sm text-white outline-none placeholder:text-[#777782] focus:border-white/30"
            />
          </label>
          <label>
            <span className="sr-only">Filter category</span>
            <select
              name="category"
              defaultValue={category}
              className="h-11 w-full rounded-xl border border-white/10 bg-[#19191c] px-3 text-sm text-white outline-none focus:border-white/30 sm:min-w-56"
            >
              <option value="">All Hindi categories</option>
              {categories.map((item) => <option key={item} value={item}>{prettyCategory(item)}</option>)}
            </select>
          </label>
          <button type="submit" className="h-11 rounded-xl bg-white px-5 text-sm font-bold text-black hover:bg-[#ececf0]">Search</button>
        </form>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#a3a3ad]">HDHub4u source catalog</p>
            <h2 className="mt-1 text-xl font-extrabold text-white">{filtered.length.toLocaleString()} titles</h2>
            <p className="mt-1 text-xs text-[#8f8f98]">{verifiedOrvixCount.toLocaleString()} have server-verified Orvix Hindi playback</p>
          </div>
          <p className="text-right text-xs text-[#8f8f98]">Page {page} of {pageCount}</p>
        </div>

        {visible.length ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {visible.map((item) => <HDHubCard key={item.source_url} item={item} />)}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-[#111113] p-10 text-center text-sm text-[#a3a3ad]">
            {all.length ? "No titles match this search." : "Hindi dub listings are loading into the catalog."}
          </div>
        )}

        <nav className="flex items-center justify-center gap-2 pt-2" aria-label="Hindi dub pages">
          {page > 1 && (
            <Link href={pageHref(page - 1)} className="inline-flex h-10 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.05] px-4 text-sm font-semibold text-white hover:bg-white/[0.1]">
              <ChevronLeft size={15} /> Previous
            </Link>
          )}
          <span className="px-3 text-xs text-[#8f8f98]">{page} / {pageCount}</span>
          {page < pageCount && (
            <Link href={pageHref(page + 1)} className="inline-flex h-10 items-center gap-1 rounded-xl border border-white/10 bg-white/[0.05] px-4 text-sm font-semibold text-white hover:bg-white/[0.1]">
              Next <ChevronRight size={15} />
            </Link>
          )}
        </nav>
      </div>
    </main>
  );
}
