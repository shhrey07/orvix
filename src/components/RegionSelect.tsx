"use client";

import { useRouter } from "next/navigation";
import { Globe2 } from "lucide-react";

export function RegionSelect({
  region,
  regions,
  provider,
  type,
  sort,
}: {
  region: string;
  regions: { code: string; label: string }[];
  provider: string;
  type: string;
  sort?: string;
}) {
  const router = useRouter();
  return (
    <div className="flex items-center gap-2 px-3 h-10 rounded-full bg-white/[0.05] border border-white/10 text-xs text-[#9fb2cf]">
      <Globe2 size={14} className="text-[#7fb5ff]" />
      <select
        aria-label="Region"
        value={region}
        onChange={(e) => {
          const q = new URLSearchParams({ region: e.target.value, type });
          if (provider) q.set("provider", provider);
          if (sort) q.set("sort", sort);
          router.push(`/providers?${q.toString()}`);
        }}
        className="bg-transparent text-white font-semibold cursor-pointer focus:outline-none"
      >
        {regions.map((r) => <option key={r.code} value={r.code} className="bg-[#0c1629]">{r.label}</option>)}
      </select>
    </div>
  );
}
