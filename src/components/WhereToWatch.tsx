"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ExternalLink, Tv2, ShoppingBag, CreditCard, Gift, Check } from "lucide-react";
import type { WatchProvider, RegionProviders } from "@/types/tmdb";
import { cn } from "@/lib/utils";
import { IMG } from "@/lib/tmdb/config";

const CATEGORIES = [
  { key: "flatrate" as const, label: "Stream", icon: Tv2 },
  { key: "rent" as const, label: "Rent", icon: CreditCard },
  { key: "buy" as const, label: "Buy", icon: ShoppingBag },
  { key: "free" as const, label: "Free", icon: Gift },
];

const PROVIDER_TINTS: Record<string, string> = {
  Netflix: "#E50914", "Prime Video": "#00A8E1", "Disney+": "#113CCF",
  "Apple TV+": "#f5f5f7", "HBO Max": "#8B5CF6", Hulu: "#1CE783", "Paramount+": "#0064FF",
  Tubi: "#E5A800", "Pluto TV": "#FFC20E", Crunchyroll: "#F47521",
};

const AD_TIER = /with ads|ad-supported|ad supported|kids|\bchannel\b|justwatch tv/i;

function ProviderTile({ p }: { p: WatchProvider }) {
  const tint = PROVIDER_TINTS[p.provider_name] || "#4e9fff";
  return (
    <div className="group flex flex-col items-center gap-2 w-[92px] shrink-0" title={p.provider_name}>
      <div className="w-[68px] h-[68px] rounded-2xl overflow-hidden bg-white/[0.06] border border-white/[0.1] flex items-center justify-center p-2 transition-all duration-300 group-hover:scale-105 group-hover:border-white/40">
        {p.logo_path ? (
          <Image
            src={IMG.logo(p.logo_path)!}
            alt={p.provider_name}
            width={54}
            height={54}
            className="object-contain rounded-lg"
          />
        ) : (
          <span
            className="w-full h-full rounded-xl flex items-center justify-center text-[10px] font-black leading-tight text-center px-1 tracking-tight"
            style={{ background: `linear-gradient(135deg, ${tint}dd, ${tint}77)`, color: p.provider_name === "Apple TV+" || p.provider_name === "Tubi" ? "#0b1424" : "#fff" }}
          >
            {p.provider_name.slice(0, 8)}
          </span>
        )}
      </div>
      <span className="text-[11px] text-[#a8bcd8] text-center leading-tight line-clamp-2">{p.provider_name}</span>
    </div>
  );
}

export function WhereToWatch({
  results,
  type,
  id,
  compact = false,
}: {
  results: Record<string, RegionProviders>;
  type: "movie" | "tv";
  id: number;
  compact?: boolean;
}) {
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]["key"]>("flatrate");

  // One country-free availability list: merge official offers across regions,
  // deduplicated by provider name, with real provider logos.
  const merged = useMemo(() => {
    const byCategory: Record<(typeof CATEGORIES)[number]["key"], WatchProvider[]> = {
      flatrate: [], rent: [], buy: [], free: [],
    };
    const seen = new Set<string>();
    for (const region of Object.values(results || {})) {
      for (const c of CATEGORIES) {
        for (const p of region[c.key] || []) {
          if (AD_TIER.test(p.provider_name)) continue;
          const key = `${c.key}:${p.provider_name.toLowerCase()}`;
          if (seen.has(key)) continue;
          seen.add(key);
          byCategory[c.key].push(p);
        }
      }
    }
    return byCategory;
  }, [results]);

  const link = Object.values(results || {}).find((r) => r.link)?.link
    || `https://www.justwatch.com/us/search?q=${id}`;

  const activeProviders = merged[cat].length > 0 ? merged[cat] :
    CATEGORIES.map((c) => merged[c.key]).find((l) => l.length > 0) || [];

  return (
    <div className={cn("glass rounded-[22px]", compact ? "p-5" : "p-6 md:p-8")}>
      <div className="mb-5">
        <p className="section-kicker mb-2">Watch by provider</p>
        <h3 className="font-display text-xl md:text-2xl font-bold text-white">Where to watch</h3>
        <p className="text-xs text-[#90a6c5] mt-1">Official streaming, rental and purchase options powered by JustWatch.</p>
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        {CATEGORIES.map((c) => {
          const count = merged[c.key].length;
          if (!count && c.key !== "flatrate") return null;
          return (
            <button
              key={c.key}
              onClick={() => setCat(c.key)}
              className={cn(
                "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all",
                cat === c.key
                  ? "bg-white text-black"
                  : "text-[#9db3d0] bg-white/[0.04] border border-white/[0.08] hover:text-white"
              )}
            >
              <c.icon size={14} /> {c.label}
              <span className="opacity-60">{count}</span>
            </button>
          );
        })}
      </div>

      {activeProviders.length > 0 ? (
        <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-2">
          {activeProviders.map((p) => (
            <ProviderTile key={`${p.provider_id}-${p.provider_name}`} p={p} />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-white/12 py-7 text-center text-sm text-[#9fb2cf]">
          No {cat} options listed yet. Check all watch options via the link below.
        </div>
      )}

      <div className="mt-5 pt-4 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs text-[#8ea5c4]">
          <Check size={13} className="text-emerald-400" /> Availability updated by JustWatch
        </span>
        <a href={link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-xs font-bold text-white hover:text-[#d2d2d7] transition-colors">
          See all watch options <ExternalLink size={13} />
        </a>
      </div>
    </div>
  );
}
