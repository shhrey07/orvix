# Orvix & AniOrvix

[![Hosted on Vercel](https://img.shields.io/badge/Hosted%20on-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://orvix-theta-nine.vercel.app/)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%26%20DB-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

**Live Demo (Hosted on Vercel):** **[https://orvix-theta-nine.vercel.app](https://orvix-theta-nine.vercel.app/)**  
**AniOrvix (Anime Hub):** **[https://orvix-theta-nine.vercel.app/anime](https://orvix-theta-nine.vercel.app/anime)**

A sleek dark cinema platform for discovering and watching **movies, TV series, anime, and manga** — **created by Shhrey**. Built with Next.js 16 (App Router), Tailwind CSS v4, Framer Motion, TMDB/JustWatch, AniList, TVmaze, and Supabase.

## Screenshots

![Orvix Hero Stage & Deck](public/screenshots/hero.jpg)

| Popular Expanding Accordion | Browse by Platform & Trending |
| :---: | :---: |
| ![Popular Accordion](public/screenshots/popular-accordion.jpg) | ![Browse by Platform & Trending](public/screenshots/platforms-trending.jpg) |

| Can't Decide? Roulette Picker | AniOrvix Popular Anime & Featured Studios |
| :---: | :---: |
| ![Can't Decide Roulette](public/screenshots/cant-decide.jpg) | ![Popular Anime & Featured Studios](public/screenshots/anime-studios.jpg) |

![Orvix Footer](public/screenshots/footer.jpg)

## Highlights

- **Orvix & AniOrvix dual experience**
  - **Orvix (`/`)**: Pure `#060607` cinema aesthetic with peeking-cat boot animation, gliding pill navbar, full-bleed hero stage with clickable deck carousel, **Top 10** (`Today` / `This week`), **Popular** horizontal expanding accordion, **Trending** (`Movies` / `Series`), **Can't decide?** curved poster roulette, and **Featured studios**.
  - **AniOrvix (`/anime`, `/manga`)**: Dedicated pure-black anime hub with cherry-blossom sakura bloom intro (`アニオルヴィクス`), **Featured Anime** spotlight strip, **Top 10 This Week** (outlined numerals + gold star badges), **You Might Also Like**, **Popular This Season**, **Anime Movies**, and full sortable catalog.
- **Official English anime titles**: Powered by **AniList GraphQL** (`title.english || title.romaji`) resolved to real TMDB IDs, with curated romaji fallbacks and TVmaze translation — zero Western cartoon leakage.
- **MoviGato dock-belt carousels**: Continuous infinite marquee with drag-to-scrub inertia, macOS Dock Gaussian magnification, `tanh` neighbor spread, and hover tooltips for both **Browse by platform** (real JustWatch app icons) and **Featured studios** (10 local official SVG marks tuned for dark/white card inversion).
- **Real cast portraits**: Automatically enriched via **TVmaze** and **Wikipedia REST** fallbacks whenever TMDB is unreachable.
- **Multi-server playback & progress**: `/watch/movie/[id]` and `/watch/tv/[id]` with server switcher, TV season/episode picker, resume support, and Continue Watching synced locally + with Supabase.
- **Accounts & personal library**: Supabase Auth (email + password), watchlist, favorites, history, and progress protected by Row Level Security.
- **PWA ready**: Web manifest, app icons, and production-only service worker (automatically skipped/cleared on localhost to prevent stale chunk caches).

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and configure:
   ```env
   TMDB_READ_ACCESS_TOKEN=   # TMDB v4 Read Access Token
   TMDB_API_KEY=             # Optional v3 fallback
   OMDB_API_KEY=             # Optional IMDb ratings enrichment
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
   ```
   When TMDB credentials are absent or unreachable, Orvix falls back seamlessly to live keyless catalogs (**JustWatch GraphQL**, **AniList GraphQL**, **TVmaze**, and **Wikipedia**).

3. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor to create `favorites`, `watchlist`, `history`, and `progress` tables with RLS policies.

4. Start the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) (or [http://localhost:3000/anime](http://localhost:3000/anime) for **AniOrvix**).

## Custom Playback Servers

Set `NEXT_PUBLIC_STREAM_SERVERS` in `.env.local` to a JSON array of embed URL templates supporting `{id}`, `{season}`, `{episode}`, and `{lang}`.

## Deployment

Hosted on **[Vercel](https://orvix-theta-nine.vercel.app/)** (`https://orvix-theta-nine.vercel.app`).

## Scripts

- `npm run dev` — start development server
- `npm run build` — production build
- `npm run start` — start production server
- `npm run lint` — ESLint

## License

This project is licensed under the [MIT License](LICENSE).

## Legal

Orvix does not host or stream any media files. Playback runs inside third-party embed players and links to official providers via JustWatch/TMDB. Uses the TMDB, AniList, and TVmaze APIs; not endorsed or certified by them.
