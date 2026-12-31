import "server-only";
import { api, safe } from "./client";

import {
  catalogDetail, catalogGenres, catalogList, catalogPackages, catalogSearch,
  catalogWatchProviders, CATALOG_GENRES, type CatalogSort, type CatalogType,
} from "@/lib/catalog/justwatch";
import { enrichEnglishTitles, fetchAniListAnime } from "@/lib/anime/english";
import { hasHindiAudio, southHindiByIds, southHindiCatalog, TRENDING_SOUTH_IDS } from "@/lib/catalog/southHindi";
import { hasEnglishHindiDub, hindiDubCatalog } from "@/lib/catalog/hindiDub";
import { hindiStatus } from "@/lib/catalog/hindiVerified";
import type { Genre, MediaDetail, MediaItem, MediaListResponse, PersonDetail, WatchProvidersResponse, SeasonDetail, ProviderOption } from "@/types/tmdb";

/**
 * Only advertise Hindi audio after the server probe confirmed it. Unknown titles
 * are treated as unavailable so badges and Hindi servers fail closed.
 */
function applyHindiStatus<T extends MediaItem>(item: T): T {
  if (hindiStatus(item.id) === "yes") return item;
  return {
    ...item,
    hindiDub: false,
    dubbed: false,
    audioLanguages: item.audioLanguages?.filter((language) => language !== "hi"),
  };
}

function withHindiAudio<T extends MediaItem>(item: T): T {
  if (hindiStatus(item.id) !== "yes") return applyHindiStatus(item);
  const south = hasHindiAudio(item.id);
  const dubbed = hasEnglishHindiDub(item.id);
  if (!south && !dubbed) return item;
  const langs = [item.original_language || "en"];
  if (!langs.includes("hi")) langs.push("hi");
  return { ...item, hindiDub: true, dubbed: dubbed && !south, audioLanguages: langs };
}

function tagHindiAudio(items: MediaItem[]): MediaItem[] {
  return items.map((item) => applyHindiStatus(withHindiAudio(item)));
}

function verifiedHindiOnly(items: MediaItem[]): MediaItem[] {
  return items.filter((item) => hindiStatus(item.id) === "yes").map(applyHindiStatus);
}

// Surface the top trending South Hindi hits inside the main trending row.
function withTrendingSouth(items: MediaItem[]): MediaItem[] {
  const seen = new Set(items.map((i) => i.id));
  const south = verifiedHindiOnly(southHindiByIds(TRENDING_SOUTH_IDS, "movie").filter((i) => !seen.has(i.id)));
  return [...south.slice(0, 8), ...items];
}

export function isLive() {
  return Boolean(process.env.TMDB_READ_ACCESS_TOKEN || process.env.TMDB_API_KEY);
}

const empty: MediaListResponse = { page: 1, results: [], total_pages: 0, total_results: 0, hasNext: false };
const currentYear = new Date().getFullYear();

const tmdbSort = (sort: CatalogSort = "popular") =>
  sort === "top_rated" ? "vote_average.desc" : sort === "newest" ? "primary_release_date.desc" : "popularity.desc";
const tvTmdbSort = (sort: CatalogSort = "popular") =>
  sort === "top_rated" ? "vote_average.desc" : sort === "newest" ? "first_air_date.desc" : "popularity.desc";

async function keylessSeasons(tvId: string): Promise<{ seasons: SeasonDetail[]; current: SeasonDetail | null } | null> {
  try {
    const res = await fetch(`https://player.embedheaven.st/api/v1/tv/${tvId}/seasons`, {
      headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const json = await res.json() as {
      seasons?: { season_number: number; name?: string; overview?: string; poster_path?: string | null; episode_count?: number; air_date?: string; episodes?: SeasonDetail["episodes"] }[];
      current?: { season_number?: number };
    };
    if (!Array.isArray(json.seasons)) return null;
    const today = new Date().toISOString().slice(0, 10);
    const seasons: SeasonDetail[] = json.seasons
      .filter((s) => s.season_number > 0 && (s.episodes?.length || s.episode_count || 0) > 0 && (!s.air_date || s.air_date <= today))
      .map((s) => ({
        id: Number(tvId) * 100 + s.season_number,
        season_number: s.season_number,
        name: s.name || `Season ${s.season_number}`,
        overview: s.overview,
        air_date: s.air_date,
        poster_path: s.poster_path || null,
        episodes: (s.episodes || []).map((e) => ({ ...e, season_number: s.season_number })),
      }));
    const current = seasons.find((s) => s.season_number === json.current?.season_number) || seasons[0] || null;
    return { seasons, current };
  } catch {
    return null;
  }
}

export const data = {
  isLive,

  async trending(type: "all" | "movie" | "tv" = "all", _window: "day" | "week" = "week"): Promise<MediaListResponse> {
    if (!isLive()) return catalogList({ type, sort: "trending", perPage: 30 });
    return safe(api.trending(type, _window), () => catalogList({ type, sort: "trending", perPage: 30 }));
  },

  async home(): Promise<{
    hero: MediaItem[];
    trending: MediaItem[];
    popularMovies: MediaItem[];
    popularTv: MediaItem[];
    upcoming: MediaItem[];
    nowPlaying: MediaItem[];
    southHindi: MediaItem[];
    southClassics: MediaItem[];
    southSeries: MediaItem[];
    hindiDubbedMovies: MediaItem[];
    hindiDubbedSeries: MediaItem[];
    topRated: MediaItem[];
    genres: Genre[];
  }> {
    const southHindi = verifiedHindiOnly(southHindiCatalog(1, 20).results);
    const southClassics = verifiedHindiOnly(southHindiCatalog(1, 16, "classics").results);
    const southSeries = verifiedHindiOnly(southHindiCatalog(1, 9, "tv").results);
    const hindiDubbedMovies = verifiedHindiOnly(hindiDubCatalog(1, 20, "movie").results);
    const hindiDubbedSeries = verifiedHindiOnly(hindiDubCatalog(1, 12, "tv").results);
    if (!isLive()) {
      const [hero, trending, popularMovies, popularTv, upcoming, nowPlaying, topRated, genres] = await Promise.all([
        catalogList({ sort: "trending", perPage: 14 }),
        catalogList({ sort: "trending", perPage: 36 }),
        catalogList({ type: "movie", sort: "popular", perPage: 36 }),
        catalogList({ type: "tv", sort: "popular", perPage: 28 }),
        catalogList({ type: "movie", sort: "newest", perPage: 24, minYear: currentYear, maxYear: currentYear + 2 }),
        catalogList({ type: "movie", sort: "popular", perPage: 24, minYear: currentYear - 1, maxYear: currentYear }),
        catalogList({ sort: "top_rated", perPage: 28 }),
        catalogGenres(),
      ]);
      return {
        hero: tagHindiAudio(hero.results.filter((i) => i.backdrop_path).slice(0, 6)),
        trending: withTrendingSouth(tagHindiAudio(trending.results)),
        popularMovies: tagHindiAudio(popularMovies.results),
        popularTv: tagHindiAudio(popularTv.results),
        upcoming: tagHindiAudio(upcoming.results),
        nowPlaying: tagHindiAudio(nowPlaying.results),
        southHindi,
        southClassics,
        southSeries,
        hindiDubbedMovies,
        hindiDubbedSeries,
        topRated: tagHindiAudio(topRated.results),
        genres,
      };
    }
    const [trending, popularMovies, popularTv, upcoming, nowPlaying, topRated, mg, tg] = await Promise.all([
      safe(api.trending("all", "week"), () => catalogList({ sort: "trending", perPage: 36 })),
      safe(api.popularMovies(), () => catalogList({ type: "movie", sort: "popular", perPage: 36 })),
      safe(api.popularTv(), () => catalogList({ type: "tv", sort: "popular", perPage: 28 })),
      safe(api.upcomingMovies(), () => catalogList({ type: "movie", sort: "newest", perPage: 24 })),
      safe(api.nowPlayingMovies(), () => catalogList({ type: "movie", sort: "newest", perPage: 24 })),
      safe(api.topRatedMovies(), () => catalogList({ sort: "top_rated", perPage: 28 })),
      safe(api.movieGenres(), { genres: CATALOG_GENRES }),
      safe(api.tvGenres(), { genres: CATALOG_GENRES }),
    ]);
    const seen = new Set<number>();
    const genreMap = new Map<number, string>();
    [...mg.genres, ...tg.genres].forEach((g) => genreMap.set(g.id, g.name));
    const hero = trending.results.filter((i) => i.backdrop_path && !seen.has(i.id) && (seen.add(i.id), true)).slice(0, 6);
    return {
      hero: tagHindiAudio(hero.length ? hero : trending.results.filter((i) => i.backdrop_path).slice(0, 6)),
      trending: withTrendingSouth(tagHindiAudio(trending.results)),
      popularMovies: tagHindiAudio(popularMovies.results),
      popularTv: tagHindiAudio(popularTv.results),
      upcoming: tagHindiAudio(upcoming.results),
      nowPlaying: tagHindiAudio(nowPlaying.results),
      southHindi,
      southClassics,
      southSeries,
      hindiDubbedMovies,
      hindiDubbedSeries,
      topRated: tagHindiAudio(topRated.results),
      genres: [...genreMap.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)),
    };
  },

  async southHindi(page = 1, perPage = 30, kind: "movie" | "tv" | "classics" = "movie"): Promise<MediaListResponse> {
    const res = southHindiCatalog(page, perPage, kind);
    return { ...res, results: verifiedHindiOnly(res.results) };
  },

  async hindiDubbed(page = 1, perPage = 30, kind: "movie" | "tv" = "movie"): Promise<MediaListResponse> {
    const res = hindiDubCatalog(page, perPage, kind);
    return { ...res, results: verifiedHindiOnly(res.results) };
  },

  async browse(
    type: "movie" | "tv",
    category: "popular" | "top_rated" | "upcoming" | "on_the_air" | "now_playing",
    page = 1,
    sort: CatalogSort = category === "top_rated" ? "top_rated" : category === "upcoming" ? "newest" : "popular"
  ): Promise<MediaListResponse> {
    const minYear = category === "upcoming" || category === "now_playing" ? currentYear - 1 : undefined;
    const maxYear = category === "upcoming" ? currentYear + 2 : undefined;
    const fallback = catalogList({ type, sort, page, minYear, maxYear, perPage: 30 });
    if (!isLive()) return fallback;
    const fn = type === "movie"
      ? category === "popular" ? api.popularMovies : category === "top_rated" ? api.topRatedMovies : category === "upcoming" ? api.upcomingMovies : api.nowPlayingMovies
      : category === "popular" ? api.popularTv : category === "top_rated" ? api.topRatedTv : api.onTheAirTv;
    return safe(fn(page), () => fallback).then((res) => ({ ...res, results: tagHindiAudio(res.results) }));
  },

  async genres(): Promise<{ movie: Genre[]; tv: Genre[] }> {
    if (!isLive()) {
      const list = await catalogGenres();
      return { movie: list, tv: list };
    }
    const [m, t] = await Promise.all([
      safe(api.movieGenres(), { genres: CATALOG_GENRES }),
      safe(api.tvGenres(), { genres: CATALOG_GENRES }),
    ]);
    return { movie: m.genres, tv: t.genres };
  },

  async byGenre(type: "movie" | "tv", id: string, page = 1, sort: CatalogSort = "popular"): Promise<MediaListResponse> {
    const genreId = Number(id);
    if (!Number.isFinite(genreId)) return empty;
    const fallback = catalogList({ type, genreId, page, sort, perPage: 30 });
    if (!isLive()) return fallback;
    const extra = sort === "top_rated" ? { "vote_count.gte": 100 } : {};
    return safe(
      type === "movie"
        ? api.discoverMovies({ with_genres: id, page, sort_by: tmdbSort(sort), include_adult: false, ...extra })
        : api.discoverTv({ with_genres: id, page, sort_by: tvTmdbSort(sort), include_adult: false, ...extra }),
      () => fallback
    );
  },

  async anime(type: "movie" | "tv", page = 1, sort: CatalogSort = "popular"): Promise<MediaListResponse> {
    // Prefer AniList official English-titled Japanese anime resolved to real TMDB IDs.
    const animeFallback = async (): Promise<MediaListResponse> => {
      const fromAniList = await fetchAniListAnime(type, page, sort, async (query, t) => {
        const res = await catalogSearch(query, t, 1);
        const q = query.toLowerCase();
        const exact = res.results.find((i) => (i.title || i.name || "").toLowerCase() === q);
        return exact || res.results[0] || null;
      });
      if (fromAniList && fromAniList.results.length >= 4) return fromAniList;

      const list = await catalogList({ type, genreId: 16, page, sort, perPage: 36 });
      const western = /\b(simpsons|south park|family guy|rick and morty|bob's burgers|american dad|futurama|sponge|bluey|peppa|paw patrol|bojack|archer|big mouth|invincible|arcane|hazbin|grinch|rudolph|charlie brown|batman|coyote|king of the hill|garfield|wildwood|cat in the hat)\b/i;
      const filtered = list.results.filter((i) => !western.test(i.title || i.name || ""));
      return { ...list, results: await enrichEnglishTitles(filtered) };
    };

    if (!isLive()) return animeFallback();
    const extra = sort === "top_rated" ? { "vote_count.gte": 100 } : {};
    const res = await safe(
      type === "movie"
        ? api.discoverMovies({ with_genres: "16", with_original_language: "ja", page, sort_by: tmdbSort(sort), include_adult: false, ...extra })
        : api.discoverTv({ with_genres: "16", with_original_language: "ja", page, sort_by: tvTmdbSort(sort), include_adult: false, ...extra }),
      animeFallback
    );
    return { ...res, results: await enrichEnglishTitles(res.results) };
  },

  async detail(type: "movie" | "tv", id: string): Promise<MediaDetail | null> {
    const withSeasons = async (d: MediaDetail | null): Promise<MediaDetail | null> => {
      if (d && type === "tv") {
        const s = await keylessSeasons(id);
        if (s) {
          d.seasons = s.seasons.map((x) => ({
            season_number: x.season_number, name: x.name, episode_count: x.episodes.length,
            poster_path: x.poster_path, air_date: x.air_date,
          }));
          d.number_of_seasons = s.seasons.length;
          d.number_of_episodes = s.seasons.reduce((n, x) => n + x.episodes.length, 0);
        }
      }
      return d;
    };
    const officialSeasons = (d: MediaDetail) => {
      if (type === "tv" && d.seasons) {
        const today = new Date().toISOString().slice(0, 10);
        d.seasons = d.seasons.filter((s) =>
          s.season_number > 0 && s.episode_count > 0 && (!s.air_date || s.air_date <= today)
        );
        d.number_of_seasons = d.seasons.length;
        d.number_of_episodes = d.seasons.reduce((n, s) => n + s.episode_count, 0);
      }
      return d;
    };
    const tag = <T extends MediaItem | null>(d: T): T => (d ? withHindiAudio(d) : d);
    if (!isLive()) return withSeasons(tag(await catalogDetail(type, Number(id))));
    try {
      const d = type === "movie" ? await api.movieDetail(id) : await api.tvDetail(id);
      return tag(officialSeasons({ ...d, media_type: type }));
    } catch {
      return withSeasons(tag(await catalogDetail(type, Number(id))));
    }
  },

  async search(query: string, type: "all" | "movie" | "tv" | "person" = "all", page = 1): Promise<MediaListResponse> {
    const q = query.trim();
    if (!q) return empty;
    if (!isLive()) return catalogSearch(q, type as CatalogType, page);
    const fallback = catalogSearch(q, type as CatalogType, page);
    if (type === "movie") return safe(api.searchMovies(q, page), () => fallback).then((r) => ({ ...r, results: tagHindiAudio(r.results) }));
    if (type === "tv") return safe(api.searchTv(q, page), () => fallback).then((r) => ({ ...r, results: tagHindiAudio(r.results) }));
    return safe(api.searchMulti(q, page), () => fallback).then((r) => ({ ...r, results: tagHindiAudio(r.results) }));
  },

  async person(id: string): Promise<PersonDetail | null> {
    if (!isLive()) return null;
    return safe(api.personDetail(id), null);
  },

  async watchProviders(type: "movie" | "tv", id: string): Promise<WatchProvidersResponse> {
    const fallback = catalogWatchProviders(type, Number(id));
    if (!isLive()) return fallback;
    return safe(api.watchProviders(type, id), () => fallback);
  },

  async providerList(_type: "movie" | "tv" = "movie", _region = "US"): Promise<ProviderOption[]> {
    // One global, country-free platform list with real JustWatch logos.
    return catalogPackages();
  },

  async discoverByProvider(
    type: "all" | "movie" | "tv",
    providerId: string,
    page = 1,
    sort: CatalogSort = "newest"
  ): Promise<MediaListResponse> {
    // JustWatch resolves the numeric packageId to its country-scoped 3-letter
    // provider code, so every platform returns its own real catalog.
    return catalogList({
      type, packages: [providerId], page, sort, perPage: 30,
      ...(sort === "newest" ? {} : { minYear: currentYear - 25, maxYear: currentYear + 1 }),
    });
  },

  async season(tvId: string, seasonNumber: number): Promise<SeasonDetail | null> {
    if (isLive()) {
      const live = await safe(api.season(tvId, seasonNumber), null as unknown as SeasonDetail);
      if (live) return live;
    }
    const s = await keylessSeasons(tvId);
    return s?.seasons.find((x) => x.season_number === seasonNumber) || s?.current || null;
  },
};
