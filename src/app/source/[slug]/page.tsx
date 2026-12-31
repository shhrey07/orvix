import Link from "next/link";
import { notFound } from "next/navigation";
import { AudioLines, ArrowLeft, ExternalLink, Play } from "lucide-react";
import { getHDHubCandidates } from "@/lib/catalog/hdhub4uIndex";
import { hindiStatus } from "@/lib/catalog/hindiVerified";

type PageProps = {
  params: Promise<{ slug: string }>;
};

function slugToTitle(slug: string): string {
  return slug
    .split("-")
    .map((part) => (part.length > 3 ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(" ");
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  return {
    title: `${slugToTitle(slug)} | Orvix Hindi Dub`,
    description: "Hindi dubbed movie or series listing with Orvix playback details.",
  };
}

export default async function SourcePage({ params }: PageProps) {
  const { slug } = await params;
  const candidates = await getHDHubCandidates();
  const item = candidates.find((c) => c.source_url.endsWith(`/${slug}/`));

  if (!item) notFound();

  const tmdb = item.tmdb;
  const verified = Boolean(tmdb) && hindiStatus(tmdb!.id) === "yes";

  return (
    <main className="min-h-screen pt-28 pb-16">
      <div className="container-shell space-y-8">
        <Link
          href="/hindi-dubs"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#a3a3ad] hover:text-white"
        >
          <ArrowLeft size={16} /> Back to Hindi Dub catalog
        </Link>

        <article className="overflow-hidden rounded-[24px] border border-[#f59e0b]/25 bg-gradient-to-br from-[#3b2609]/40 via-[#15120d] to-[#0a0a0c]">
          <div className="grid md:grid-cols-[320px_1fr]">
            <div className="relative aspect-[2/3] w-full bg-[#111113]">
              {item.poster_url ? (
                <img
                  src={item.poster_url}
                  alt={item.title}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full items-center justify-center p-8 text-center text-sm font-bold text-white/70">
                  {item.title}
                </div>
              )}
            </div>

            <div className="p-6 md:p-9 space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#fde68a]/70 bg-[#fbbf24] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#17110a]">
                  <AudioLines size={14} /> Hindi dub listing
                </span>
                <h1 className="mt-3 text-2xl font-black tracking-tight text-white md:text-4xl">
                  {item.title}
                </h1>
                <p className="mt-2 text-sm text-[#c7c3bb]">
                  {item.categories.map(prettyCategory).join(" · ")}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {item.categories.map((category) => (
                  <span
                    key={category}
                    className="rounded-md border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-[#bcbcc5]"
                  >
                    {prettyCategory(category)}
                  </span>
                ))}
              </div>

              {verified && tmdb && (
                <Link
                  href={`/watch/${tmdb.media_type}/${tmdb.id}?server=nation`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#fbbf24] px-5 py-3 text-sm font-extrabold uppercase tracking-wide text-[#17110a] hover:bg-[#fcd34d]"
                >
                  <Play size={16} fill="currentColor" /> Play Hindi on Orvix
                </Link>
              )}

              {!verified && (
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-sm text-[#a3a3ad]">
                  <p className="font-semibold text-white">Playback not yet verified on Orvix</p>
                  <p className="mt-1">
                    This listing is from the HDHub4u catalog. Orvix does not have a server-verified Hindi
                    audio track for this title yet, so it is not offered here as an Orvix playback source.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <a
                  href={item.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-bold text-white hover:bg-white/[0.09]"
                >
                  <ExternalLink size={16} /> Open on HDHub4u
                </a>
                <Link
                  href="/hindi-dubs"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-bold text-[#d2d2d7] hover:bg-white/[0.09]"
                >
                  Back to catalog
                </Link>
              </div>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}

function prettyCategory(value: string): string {
  return value.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}
