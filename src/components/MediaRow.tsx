"use client";

import { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MediaCard } from "./MediaCard";
import type { MediaItem } from "@/types/tmdb";
import { cn } from "@/lib/utils";

interface Props {
  title: string;
  kicker?: string;
  items: MediaItem[];
  type?: "movie" | "tv";
  href?: string;
  size?: "default" | "large";
  variant?: "default" | "anime";
}

export function MediaRow({
  title,
  kicker,
  items,
  type,
  href,
  size = "default",
  variant = "default",
}: Props) {
  const scroller = useRef<HTMLDivElement>(null);

  const scroll = (dir: number) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  if (!items?.length) return null;

  return (
    <section className="py-6 md:py-8">
      <div className="px-[var(--pad)]">
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            {kicker && (
              <p
                className={cn(
                  "text-[11px] font-bold uppercase tracking-[0.2em] mb-1.5",
                  variant === "anime" ? "text-[#ffb8d4]" : "text-[#8f8f98]"
                )}
              >
                {kicker}
              </p>
            )}
            <h2 className="text-[clamp(1.25rem,1.8vw,1.75rem)] font-extrabold text-white tracking-tight leading-tight">
              {title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {href && (
              <Link
                href={href}
                className="hidden sm:inline-flex items-center gap-1 text-[13px] font-medium text-[#8f8f98] hover:text-white transition-colors mr-1.5"
              >
                View all <ChevronRight size={14} />
              </Link>
            )}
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
      </div>

      <div className="relative">
        <div
          ref={scroller}
          className="flex gap-4 overflow-x-auto hide-scrollbar scroll-smooth px-[var(--pad)] py-1 snap-x snap-mandatory"
        >
          {items.map((item, i) => (
            <div
              key={`${item.media_type || type || "m"}-${item.id}`}
              className={cn(
                "snap-start shrink-0",
                size === "large"
                  ? "w-[168px] sm:w-[196px] lg:w-[218px]"
                  : "w-[144px] sm:w-[168px] lg:w-[188px]"
              )}
            >
              <MediaCard
                item={item}
                type={type || (item.media_type === "tv" ? "tv" : "movie")}
                index={i}
                size={size}
                variant={variant}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
