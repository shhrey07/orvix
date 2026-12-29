import Link from "next/link";
import { CatMark } from "./SplashScreen";

export function Footer() {
  return (
    <footer className="relative mt-20 border-t border-white/[0.08] bg-[#060607]">
      <div className="px-[var(--pad)] py-14 md:py-16">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-10 md:gap-8">
          <div className="col-span-2 md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-3 mb-4 group">
              <CatMark className="w-11 h-auto text-white transition-transform duration-300 group-hover:scale-105" />
              <span className="text-[15px] font-semibold tracking-[0.28em] uppercase text-white">
                ORVIX
              </span>
            </Link>
            <p className="text-[#8f8f98] text-sm leading-7 max-w-sm">
              Discover movies, series, and anime worth your time. Switch anytime to{" "}
              <Link href="/anime" className="text-[#ffb8d4] hover:underline font-medium">
                AniOrvix
              </Link>{" "}
              for anime and manga discovery.
            </p>
            <div className="flex items-center gap-3 mt-6">
              <a
                href="https://www.themoviedb.org/"
                target="_blank"
                rel="noreferrer"
                className="w-9 h-9 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center text-[#d2d2d7] hover:text-white hover:bg-white/[0.12] transition-all"
                aria-label="TMDB"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M4 4h2.5l3 9 3-9H15l-4.5 13H8L4 4zm11 0h2l3 6.5V4h2v16h-2l-3.5-7.5V20H15V4z" />
                </svg>
              </a>
              <span className="text-xs text-[#8f8f98]">Powered by TMDB</span>
            </div>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-white font-semibold text-sm mb-4">Browse</h4>
            <ul className="space-y-2.5 text-sm text-[#8f8f98]">
              <li><Link href="/movie" className="hover:text-white transition-colors">Movies</Link></li>
              <li><Link href="/tv" className="hover:text-white transition-colors">Series</Link></li>
              <li><Link href="/anime" className="hover:text-[#ffb8d4] transition-colors">AniOrvix</Link></li>
              <li><Link href="/manga" className="hover:text-white transition-colors">Manga</Link></li>
              <li><Link href="/schedule" className="hover:text-white transition-colors">Schedule</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-white font-semibold text-sm mb-4">Account</h4>
            <ul className="space-y-2.5 text-sm text-[#8f8f98]">
              <li><Link href="/login" className="hover:text-white transition-colors">Sign in</Link></li>
              <li><Link href="/library" className="hover:text-white transition-colors">My List</Link></li>
              <li><Link href="/library?tab=watchlist" className="hover:text-white transition-colors">Watchlist</Link></li>
              <li><Link href="/providers" className="hover:text-white transition-colors">Providers</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h4 className="text-white font-semibold text-sm mb-4">Orvix &amp; AniOrvix</h4>
            <p className="text-sm text-[#8f8f98] leading-7">
              A sleek dark cinema experience for films, shows, anime, and manga — crafted for effortless discovery.
            </p>
            <p className="text-xs text-[#686870] mt-5 leading-6">
              Uses the TMDB API but is not endorsed or certified by TMDB.
            </p>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8f8f98]">
          <p>
            © {new Date().getFullYear()} Orvix &amp; AniOrvix · Created by{" "}
            <span className="font-semibold text-white">Shhrey</span>
          </p>
          <p className="flex items-center gap-2">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-white" />
            Next.js · TMDB · Supabase ·{" "}
            <a
              href="https://vercel.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-white/90 hover:text-white transition-colors"
            >
              <svg width="11" height="10" viewBox="0 0 76 65" fill="currentColor" aria-hidden="true">
                <path d="M37.5274 0L75.0548 65H0L37.5274 0Z" />
              </svg>
              Hosted on Vercel
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
