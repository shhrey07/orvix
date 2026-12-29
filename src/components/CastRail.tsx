"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { IMG } from "@/lib/tmdb/config";
import { cn } from "@/lib/utils";

interface CastMember {
  id: number;
  name: string;
  character?: string;
  job?: string;
  profile_path: string | null;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
}

function CastCard({ person, index }: { person: CastMember; index: number }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const src = !failed ? IMG.profile(person.profile_path, "w185") : null;
  const card = (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: 0.45,
        delay: Math.min(index * 0.04, 0.36),
        ease: [0.22, 1, 0.36, 1],
      }}
      className="group shrink-0 w-[134px] md:w-[154px] snap-start"
    >
      <div className="relative w-full aspect-[2/3] rounded-[14px] overflow-hidden bg-[#111113] border border-white/[0.09] group-hover:border-white/30 transition-all duration-300 group-hover:-translate-y-1 shadow-[0_12px_32px_rgba(0,0,0,0.5)]">
        {src ? (
          <Image
            src={src}
            alt={person.name}
            fill
            sizes="160px"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={cn(
              "object-cover object-top transition-all duration-500 ease-out group-hover:scale-105",
              loaded ? "opacity-100" : "opacity-0"
            )}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#1a1a1d] to-[#111113] p-3 text-center gap-2">
            <span className="w-12 h-12 rounded-full bg-white/[0.08] border border-white/10 flex items-center justify-center text-sm font-bold text-white/80">
              {initials(person.name)}
            </span>
            <span className="text-[11px] font-medium text-[#8f8f98] line-clamp-2">{person.name}</span>
          </div>
        )}
      </div>
      <p className="mt-2.5 text-[13.5px] font-semibold text-white truncate group-hover:text-white transition-colors">
        {person.name}
      </p>
      <p className="text-[11.5px] text-[#8f8f98] truncate">{person.character || person.job || "Cast"}</p>
    </motion.div>
  );

  // Negative IDs are JustWatch fallback IDs (no TMDB /person page); keep positive IDs linked.
  if (person.id > 0) {
    return (
      <Link href={`/person/${person.id}`} className="block outline-none">
        {card}
      </Link>
    );
  }
  return card;
}

export function CastRail({ cast }: { cast: CastMember[] }) {
  const scroller = useRef<HTMLDivElement>(null);

  if (!cast.length) return null;

  const scroll = (dir: number) => {
    scroller.current?.scrollBy({ left: dir * scroller.current.clientWidth * 0.78, behavior: "smooth" });
  };

  return (
    <section className="pt-12 md:pt-16" id="more">
      <div className="px-[var(--pad)] flex items-end justify-between gap-4 mb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8f8f98] mb-1.5">
            The people behind it
          </p>
          <h2 className="text-[clamp(1.35rem,2vw,1.9rem)] font-extrabold text-white tracking-tight leading-none">
            Cast &amp; crew
          </h2>
        </div>

        <div className="hidden sm:flex items-center gap-2">
          <button
            onClick={() => scroll(-1)}
            aria-label="Scroll left"
            className="w-9 h-9 rounded-full bg-white/[0.06] border border-white/10 text-white flex items-center justify-center hover:bg-white/[0.14] transition-all active:scale-95"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => scroll(1)}
            aria-label="Scroll right"
            className="w-9 h-9 rounded-full bg-white/[0.06] border border-white/10 text-white flex items-center justify-center hover:bg-white/[0.14] transition-all active:scale-95"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div
        ref={scroller}
        className="flex gap-4 overflow-x-auto hide-scrollbar scroll-smooth px-[var(--pad)] py-2 snap-x snap-mandatory"
      >
        {cast.map((p, i) => (
          <CastCard key={`${p.id}-${p.name}`} person={p} index={i} />
        ))}
      </div>
    </section>
  );
}
