import Link from "next/link";
import { Sparkles } from "lucide-react";
import { data } from "@/lib/tmdb";
import { Hero } from "@/components/Hero";
import { MediaRow } from "@/components/MediaRow";
import { ContinueWatching } from "@/components/ContinueWatching";
import { BrowseByPlatform } from "@/components/sections/BrowseByPlatform";
import { TopTen } from "@/components/sections/TopTen";
import { PopularAccordion } from "@/components/sections/PopularAccordion";
import { TrendingRow } from "@/components/sections/TrendingRow";
import { CantDecide } from "@/components/sections/CantDecide";
import { FeaturedStudios } from "@/components/sections/FeaturedStudios";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [home, animeShows, providers] = await Promise.all([
    data.home(),
    data.anime("tv", 1, "popular"),
    data.providerList("movie"),
  ]);

  const combinedPool = [...home.trending, ...home.popularMovies, ...home.popularTv];

  return (
    <div className="pb-12 bg-[#060607]">
      {/* 1. MoviGato Full-Bleed Hero Stage + Deck */}
      <Hero items={home.hero.length ? home.hero : home.trending} />

      <div className="relative z-10 -mt-10 space-y-2 md:space-y-4">
        {/* 2. Continue Watching (auto-shown when progress exists) */}
        <ContinueWatching />

        {/* 3. MoviGato Top 10 (Today / This week toggle) */}
        <TopTen
          title="Top 10"
          items={home.trending}
          weeklyItems={home.popularMovies}
        />

        {/* 4. MoviGato Signature Popular Accordion */}
        <PopularAccordion
          weekItems={home.trending}
          todayItems={home.popularMovies}
          allTimeItems={home.topRated}
        />

        {/* 5. Browse by platform (real official logos from JustWatch) */}
        <BrowseByPlatform providers={providers} />

        {/* 6. MoviGato Trending (Movies / Series toggle) */}
        <TrendingRow movies={home.popularMovies} series={home.popularTv} />

        {/* 7. AniOrvix Crossover Banner */}
        <section className="px-[var(--pad)] py-4 md:py-6">
          <div className="relative overflow-hidden rounded-[20px] border border-[#ffb8d4]/20 bg-[#0d0a0e] px-6 py-7 md:px-10 md:py-9 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#ffb8d4] mb-1.5">
                <Sparkles size={12} /> アニオルヴィクス
              </p>
              <h2 className="text-xl md:text-2xl font-extrabold text-white tracking-tight">
                Looking for anime? Visit <span className="text-[#ffb8d4]">AniOrvix</span>
              </h2>
              <p className="mt-1 text-sm text-[#a6a0a8]">
                Sakura intro, top anime picks, anime movies, and manga — all in one dedicated hub.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link href="/anime" className="btn primary">
                Open AniOrvix
              </Link>
              <Link href="/manga" className="btn">
                Manga
              </Link>
            </div>
          </div>
        </section>

        {/* 8. MoviGato Can't Decide Roulette */}
        <CantDecide items={combinedPool} />

        {/* 9. Series everyone is watching */}
        <MediaRow
          title="Series everyone is watching"
          items={home.popularTv}
          type="tv"
          href="/tv?category=popular"
        />

        {/* 10. Anime on AniOrvix preview row */}
        {animeShows.results.length > 0 && (
          <MediaRow
            kicker="AniOrvix"
            title="Popular anime"
            items={animeShows.results.slice(0, 16)}
            type="tv"
            href="/anime"
            variant="anime"
          />
        )}

        {/* 11. Featured studios */}
        <FeaturedStudios />

        {/* 12. South Hindi movies & series (Hindi dubbed, 1993–2026) */}
        <MediaRow
          kicker="Hindi dubbed · Tamil / Telugu / Malayalam / Kannada · 1950–2026"
          title="South Hindi movies"
          items={home.southHindi}
          type="movie"
          href="/movie?category=south_hindi"
        />
        <MediaRow
          kicker="Evergreen South classics · 1950–1995"
          title="South Hindi classics"
          items={home.southClassics}
          type="movie"
          href="/movie?category=south_classics"
        />
        <MediaRow
          kicker="Hindi dubbed South series"
          title="South Hindi series"
          items={home.southSeries}
          type="tv"
          href="/tv?category=south_hindi"
        />

        {/* 12b. English movies & series with a Hindi dubbed version on Orvix Nation */}
        <MediaRow
          kicker="Hindi Dub badge · English + Hindi audio on Orvix Nation"
          title="Hindi dubbed movies"
          items={home.hindiDubbedMovies}
          type="movie"
          href="/movie?category=hindi_dubbed"
        />
        <MediaRow
          kicker="Hindi Dub badge · series & shows"
          title="Hindi dubbed series"
          items={home.hindiDubbedSeries}
          type="tv"
          href="/tv?category=hindi_dubbed"
        />

        {/* 13. Top rated & Airing today */}
        <MediaRow
          title="Top rated movies"
          items={home.topRated}
          type="movie"
          href="/movie?category=top_rated"
        />
        <MediaRow
          title="Airing today"
          items={home.nowPlaying}
          type="movie"
          href="/movie?category=now_playing"
        />
      </div>
    </div>
  );
}
