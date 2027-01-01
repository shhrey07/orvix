<div align="center">

# ORVIX

### A premium cinematic discovery & streaming experience

[![Live Demo](https://img.shields.io/badge/Live-Demo-111111?style=for-the-badge&logo=vercel&logoColor=white)](https://orvix-theta-nine.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%26%20Data-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-EAB308?style=for-the-badge)](LICENSE)

**[Live Product](https://orvix-theta-nine.vercel.app/)** · **[AniOrvix](https://orvix-theta-nine.vercel.app/anime)** · **[Report Issue](https://github.com/shhrey07/orvix/issues)**

</div>

---

## Overview

**Orvix** is a modern entertainment platform for discovering movies, TV series, anime, and manga through a polished, cinema-inspired interface. It combines rich metadata, real provider discovery, multi-server playback, personal library features, and a dedicated anime experience called **AniOrvix**.

Built with a product-first mindset: fast browsing, elegant motion, resilient data fallbacks, and a premium dark visual system.

## Product Experience

| Movies & TV | Anime Hub |
|---|---|
| Cinematic home with curated rails, trending titles, studios, and smart discovery. | Dedicated AniOrvix space with anime-focused browsing, top picks, and seasonal collections. |

### Core Highlights

- **Premium cinematic UI** — dark, high-contrast interface with refined motion, immersive hero sections, and responsive layouts.
- **Movies, TV, Anime & Manga** — unified discovery experience across formats.
- **AniOrvix** — a dedicated anime destination with curated anime rails and catalog browsing.
- **Multi-server playback** — watch pages with server switching, resume support, and TV season/episode navigation.
- **Episode-first TV experience** — season selector, episode cards, still previews, and progress-aware playback flow.
- **Cast & people pages** — rich cast rails with portrait fallbacks and person detail views.
- **Personal library** — favorites, watchlist, history, and continue-watching powered by Supabase.
- **Watch Together** — shared viewing flow for synchronized sessions.
- **Provider discovery** — where-to-watch integrations and platform-aware browsing.
- **PWA-ready** — installable experience with manifest and production service worker.
- **Resilient data layer** — TMDB-first with smart fallbacks for catalog and media metadata.

## Screenshots

![Orvix Hero](public/screenshots/hero.jpg)

| Popular Accordion | Browse by Platform & Trending |
|:--:|:--:|
| ![Popular Accordion](public/screenshots/popular-accordion.jpg) | ![Browse by Platform & Trending](public/screenshots/platforms-trending.jpg) |

| Can't Decide? | AniOrvix |
|:--:|:--:|
| ![Can't Decide Roulette](public/screenshots/cant-decide.jpg) | ![Popular Anime & Featured Studios](public/screenshots/anime-studios.jpg) |

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **UI:** React 19, Tailwind CSS v4, Framer Motion, Lucide Icons
- **Backend/Data:** Supabase (Auth, Database, RLS), TMDB, JustWatch, AniList, TVmaze, OMDb
- **Deployment:** Vercel

## Architecture Notes

- **App Router-first** structure for pages, API routes, and server-rendered metadata.
- **Server-side data fetching** for detail pages and catalog composition.
- **Client-side playback UX** for server selection, resume, sync, and episode switching.
- **Fallback-aware media rendering** for posters, backdrops, cast portraits, and episode stills.
- **Row Level Security** in Supabase for user-owned library data.

## Getting Started

### 1. Clone & install

```bash
git clone https://github.com/shhrey07/orvix.git
cd orvix
npm install
```

### 2. Configure environment

Create `.env.local`:

```env
TMDB_READ_ACCESS_TOKEN=      # TMDB v4 Read Access Token (recommended)
TMDB_API_KEY=                # Optional TMDB v3 API key fallback
OMDB_API_KEY=                # Optional IMDb/ratings enrichment

NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

> If TMDB credentials are missing or unavailable, Orvix falls back to available catalog providers where possible.

### 3. Set up Supabase

Run the SQL in [`supabase/schema.sql`](supabase/schema.sql) inside the Supabase SQL Editor to create:

- `favorites`
- `watchlist`
- `history`
- `progress`

The schema includes Row Level Security policies for user-scoped data.

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

```bash
npm run dev     # Start development server
npm run build   # Create production build
npm run start   # Run production server
npm run lint    # Lint codebase
```

## Custom Stream Servers

You can provide custom embed servers via `NEXT_PUBLIC_STREAM_SERVERS`:

```env
NEXT_PUBLIC_STREAM_SERVERS=[{"id":"custom","name":"Custom","movie":"https://example.com/movie/{id}","tv":"https://example.com/tv/{id}/{season}/{episode}"}]
```

Supported placeholders: `{id}`, `{season}`, `{episode}`, `{lang}`.

## Deployment

Orvix is deployed on **Vercel**.

For production:

1. Add the required environment variables in Vercel.
2. Connect the GitHub repository.
3. Deploy the `main`/production branch.

## Legal

Orvix does not host, upload, or store any media files. Playback is provided through third-party embeds, and availability depends on external sources. Metadata and artwork are sourced from third-party APIs/providers including TMDB, JustWatch, AniList, TVmaze, and OMDb where applicable.

This project is for educational/product demonstration purposes. Please respect content rights and local laws.

## License

Licensed under the [MIT License](LICENSE).

---

<div align="center">
  <sub>Crafted by Shhrey · Orvix</sub>
</div>
