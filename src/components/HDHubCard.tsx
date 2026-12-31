import Image from "next/image";
import Link from "next/link";
import { AudioLines, ExternalLink, Play } from "lucide-react";

type HDHubEntry = {
  title: string;
  source_url: string;
  poster_url: string;
  categories: string[];
  tmdb?: { id: number; media_type: "movie" | "tv"; title: string; confidence: string } | null;
};

function displayTitle(raw: string) {
  const movie = raw.match(/^(.+?)\s+\(((?:19|20)\d{2})\)/);
  if (movie) return { title: movie[1].trim(), year: movie[2] };
  const series = raw.match(/^(.+?)\s+\((Season\s+\d+|S\d+)/i);
  if (series) return { title: series[1].trim(), year: "Series" };
  return { title: raw.split(/\s(?:WEB[- ]?DL|DS4K|BluRay|HDRip|Hindi\s*\()/i)[0].trim(), year: "" };
}

function identity(url: string) {
  try {
    const u = new URL(url);
    return u.pathname.split("/").filter(Boolean).pop() || "";
  } catch {
    return "";
  }
}

function safeHttpsUrl(value: string, hostname: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === hostname ? url.toString() : null;
  } catch {
    return null;
  }
}

export function HDHubCard({ item }: { item: HDHubEntry }) {
  const source = safeHttpsUrl(item.source_url, "new19.hdhub4u.cl");
  const poster = safeHttpsUrl(item.poster_url, "image.tmdb.org");
  const meta = displayTitle(item.title);
  const isVoiceOver = /voice\s*over/i.test(item.title) || item.categories.some((category) => /voiceover/i.test(category));
  if (!source) return null;

  return (
    <article className="group block min-w-0">
      <Link
        href={`/source/${identity(item.source_url)}`}
        className="block outline-none"
        aria-label={`Open ${meta.title} ${isVoiceOver ? "Hindi voiceover" : "Hindi dub"} on Orvix`}
      >
        <div className="relative aspect-[2/3] overflow-hidden rounded-[12px] border border-[#f59e0b]/50 bg-[#111113] shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-[#fde68a]">
          {poster ? (
            <Image
              src={poster}
              alt={meta.title}
              fill
              sizes="(max-width:640px) 44vw, (max-width:1024px) 26vw, 15vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#27211a] via-[#151515] to-black p-4 text-center text-sm font-bold text-white/75">
              {meta.title}
            </div>
          )}
          <span className="absolute left-2 top-2 z-10 inline-flex items-center gap-1.5 rounded-md border border-[#fde68a] bg-[#fbbf24] px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-[#17110a] shadow-lg sm:text-[11px]">
            <AudioLines size={13} strokeWidth={2.6} /> {item.tmdb ? "ORVIX HINDI" : isVoiceOver ? "HINDI VOICEOVER" : "HINDI DUB"}
          </span>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-3 pb-3 pt-10">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#fde68a]">
              HDHub4u source <ExternalLink size={11} />
            </span>
          </div>
        </div>
      </Link>
      <div className="mt-2.5 px-0.5">
        <h3 className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-white/95 transition-colors group-hover:text-white">
          {meta.title}
        </h3>
        <p className="mt-0.5 text-[12px] text-[#a5a5ad]">{meta.year || "Hindi audio listing"}</p>
        <div className="mt-2 flex flex-col gap-1.5">
          {item.tmdb && (
            <Link
              href={`/watch/${item.tmdb.media_type}/${item.tmdb.id}?server=nation`}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#fbbf24] px-2 py-2 text-[10px] font-extrabold uppercase tracking-wide text-[#17110a] hover:bg-[#fcd34d]"
            >
              <Play size={12} fill="currentColor" /> Play Hindi on Orvix
            </Link>
          )}
          <a href={source} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1.5 text-[10px] font-semibold text-[#bcbcc5] hover:bg-white/[0.09] hover:text-white">
            HDHub4u source page <ExternalLink size={10} />
          </a>
        </div>
      </div>
    </article>
  );
}
