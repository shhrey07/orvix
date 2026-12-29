"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import type { ProviderOption } from "@/types/tmdb";
import { IMG } from "@/lib/tmdb/config";
import { useDockBelt } from "./useDockBelt";

export function BrowseByPlatform({ providers = [] }: { providers?: ProviderOption[] }) {
  const list = providers.slice(0, 18);
  const { containerRef, copies } = useDockBelt({
    amp: 0.62,
    reach: 118,
    gap: 20,
    speed: -0.6,
    foot: true,
    itemCount: list.length,
    desktopItemWidth: 152,
  });

  if (!list.length) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -60px" }}
      transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      className="belt-sec"
    >
      <div className="belt-head">
        <h2 className="text-[clamp(1.25rem,1.65vw,1.65rem)] font-extrabold text-white tracking-tight leading-none">
          Browse by platform
        </h2>
        <Link
          href="/providers"
          className="hidden sm:inline-flex items-center gap-1 text-[13px] font-medium text-[#8f8f98] hover:text-white transition-colors"
        >
          View all <ChevronRight size={14} />
        </Link>
      </div>

      <div ref={containerRef} className="belt platforms" aria-label="Streaming platforms">
        {Array.from({ length: copies }, (_, copyIdx) =>
          list.map((platform) => {
            const logo = IMG.logo(platform.logo_path);
            const isClone = copyIdx > 0;
            return (
              <Link
                key={`${copyIdx}-${platform.provider_id}`}
                href={`/providers?provider=${platform.provider_id}`}
                className="tile"
                aria-label={platform.provider_name}
                aria-hidden={isClone || undefined}
                tabIndex={isClone ? -1 : undefined}
                draggable={false}
              >
                {logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logo} alt="" draggable={false} />
                ) : (
                  <div className="tile-fallback">
                    {platform.provider_name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span>{platform.provider_name}</span>
              </Link>
            );
          })
        )}
      </div>
    </motion.section>
  );
}
