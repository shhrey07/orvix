# Orvix

A premium movie & TV show discovery and watch platform **created by Shhrey**, built with Next.js 16, TMDB, Supabase, Tailwind CSS v4, and Framer Motion. Dark navy / electric blue / black visual system with 3D hover tilt, glide carousels, scroll reveals, light & dark mode, multi-server playback, "Watch by provider", and PWA install support.

## Features
- **Browse**: trending, popular, upcoming, top-rated, now playing, and on-the-air movies & TV shows
- **Search**: titles, people, and genres with instant filters; cast biographies & filmography
- **Watch with servers**: `/watch/movie/[id]` and `/watch/tv/[id]` include a server switcher (Orvix Prime, Orvix Lite, BingeAPI, official trailer, plus your own custom servers), TV season/episode picker, reload & theatre mode, and continue-watching progress
- **Watch by provider**: official streaming/rental/buy options per country via TMDB & JustWatch on every detail/watch page, plus `/providers` to browse catalogs by Netflix, Prime Video, Disney+, Max, etc.
- **Accounts & personal library**: Supabase Auth (email + password), favorites, watchlist, viewing history, and continue-watching progress — all protected by Row Level Security
- **Design & motion**: dark navy/blue/black default palette, light mode toggle, 3D pointer-tilt + glare + zoom on movie cards, horizontal glide carousels, scroll-reveal animations, glass surfaces, responsive desktop/tablet/mobile layout
- **PWA**: manifest, maskable icons, service worker with offline shell & cached TMDB images, install prompt, mobile status bar theming

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in:
   ```env
   TMDB_READ_ACCESS_TOKEN=   # TMDB v4 Read Access Token (https://www.themoviedb.org/settings/api)
   TMDB_API_KEY=             # optional v3 fallback
   OMDB_API_KEY=             # optional, IMDb ratings enrichment (1,000/day free)
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
   ```
   TMDB is the primary catalog when credentials are present. If the TMDB API is unreachable (or no key is configured), Orvix automatically falls back to a keyless live JustWatch GraphQL catalog with full genre sorting, pagination, platform filtering and provider offers — so the app never shows a 40-title demo list.

3. In your Supabase SQL editor, run [`supabase/schema.sql`](supabase/schema.sql) to create `favorites`, `watchlist`, `history`, and `progress` tables with RLS policies. Enable Email auth in Supabase Authentication → Providers (disable "Confirm email" if you want instant sign-in during testing). Add `http://localhost:3000/**` and your production URL to Authentication → URL Configuration → Redirect URLs.

4. Start the dev server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Adding your own playback servers
Set `NEXT_PUBLIC_STREAM_SERVERS` in `.env.local` to a JSON array of embed URL templates. Supported placeholders are `{id}`, `{season}`, `{episode}`, and `{lang}`. Your servers appear first in the switcher alongside the built-in ones.

## Legal
Orvix does not host or stream any media files. Playback runs inside third-party embed players and links to official providers via TMDB/JustWatch. This product uses the TMDB API but is not endorsed or certified by TMDB.

## Scripts
- `npm run dev` — development server
- `npm run build` — production build
- `npm run start` — production server
- `npm run lint` — ESLint
