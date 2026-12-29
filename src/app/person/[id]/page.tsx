import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Calendar, MapPin } from "lucide-react";
import { data } from "@/lib/tmdb";
import { IMG } from "@/lib/tmdb/config";
import { MediaGrid } from "@/components/MediaGrid";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await data.person(id);
  return { title: p?.name || "Person" };
}

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const person = await data.person(id);
  if (!person) {
    return (
      <div className="container-shell pt-36 pb-20 text-center">
        <h1 className="text-3xl font-bold text-white">Person details unavailable</h1>
        <p className="mt-3 text-[#9fb2cf]">Configure a TMDB API key to view full cast biographies and credits.</p>
        <Link href="/" className="btn-secondary mt-6">Back home</Link>
      </div>
    );
  }
  const credits = (person.combined_credits?.cast || [])
    .filter((c) => (c.media_type === "movie" || c.media_type === "tv") && c.poster_path)
    .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
    .slice(0, 24);

  return (
    <div className="container-shell pt-32 pb-16 md:pt-36">
      <Link href="/" className="inline-flex items-center gap-2 text-sm text-[#a9bfdd] hover:text-white mb-8"><ArrowLeft size={16} /> Back</Link>
      <div className="grid md:grid-cols-12 gap-10 items-start">
        <div className="md:col-span-4 lg:col-span-3">
          <div className="aspect-[2/3] rounded-[22px] overflow-hidden bg-[#101a2e] border border-white/10 shadow-2xl relative">
            {IMG.profile(person.profile_path, "h632") ? (
              <Image src={IMG.profile(person.profile_path, "h632")!} alt={person.name} fill sizes="320px" className="object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-6xl font-bold text-[#5c82b8]">{person.name[0]}</div>
            )}
          </div>
        </div>
        <div className="md:col-span-8 lg:col-span-9">
          <p className="section-kicker mb-3">{person.known_for_department || "Cast & Crew"}</p>
          <h1 className="font-display text-4xl md:text-6xl font-bold text-white tracking-tight">{person.name}</h1>
          <div className="mt-5 flex flex-wrap gap-5 text-sm text-[#b6c9e3]">
            {person.birthday && <span className="inline-flex items-center gap-2"><Calendar size={15} className="text-[#7fb5ff]" /> {formatDate(person.birthday)}</span>}
            {person.place_of_birth && <span className="inline-flex items-center gap-2"><MapPin size={15} className="text-[#7fb5ff]" /> {person.place_of_birth}</span>}
          </div>
          {person.biography && <p className="mt-7 text-[#c2d2e8] leading-8 max-w-3xl whitespace-pre-line">{person.biography}</p>}
        </div>
      </div>
      {credits.length > 0 && (
        <div className="mt-16">
          <p className="section-kicker mb-2">Filmography</p>
          <h2 className="section-title mb-7">Known for</h2>
          <MediaGrid items={credits} />
        </div>
      )}
    </div>
  );
}
