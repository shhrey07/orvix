"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useDockBelt } from "./useDockBelt";

interface Studio {
  id: string;
  name: string;
  logo: string;
}

const STUDIOS: Studio[] = [
  { id: "420", name: "Marvel Studios", logo: "/studios/marvel.svg" },
  { id: "3", name: "Pixar", logo: "/studios/pixar.svg" },
  { id: "2", name: "Walt Disney", logo: "/studios/disney.svg" },
  { id: "1", name: "Lucasfilm", logo: "/studios/lucasfilm.svg" },
  { id: "174", name: "Warner Bros.", logo: "/studios/warner.svg" },
  { id: "33", name: "Universal", logo: "/studios/universal.svg" },
  { id: "4", name: "Paramount", logo: "/studios/paramount.svg" },
  { id: "34", name: "Sony Pictures", logo: "/studios/sony.svg" },
  { id: "41077", name: "A24", logo: "/studios/a24.svg" },
  { id: "90733", name: "NEON", logo: "/studios/neon.svg" },
];

export function FeaturedStudios() {
  const { containerRef, copies } = useDockBelt({
    amp: 0.3,
    reach: 190,
    gap: 18,
    speed: 0.6,
    foot: false,
    itemCount: STUDIOS.length,
    desktopItemWidth: 276,
  });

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
          Featured studios
        </h2>
      </div>

      <div ref={containerRef} className="belt studios" aria-label="Featured studios">
        {Array.from({ length: copies }, (_, copyIdx) =>
          STUDIOS.map((studio) => {
            const isClone = copyIdx > 0;
            return (
              <Link
                key={`${copyIdx}-${studio.id}`}
                href={`/search?company=${studio.id}`}
                className="studio"
                data-studio={studio.id}
                aria-label={studio.name}
                aria-hidden={isClone || undefined}
                tabIndex={isClone ? -1 : undefined}
                draggable={false}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={studio.logo} alt="" draggable={false} />
              </Link>
            );
          })
        )}
      </div>
    </motion.section>
  );
}
