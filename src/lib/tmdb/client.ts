import "server-only";
import { TMDB_BASE } from "./config";
import type { MediaDetail, MediaListResponse, PersonDetail, Genre, WatchProvidersResponse, SeasonDetail, ProviderOption } from "@/types/tmdb";

type Params = Record<string, string | number | boolean | undefined>;

let failures = 0;
let downUntil = 0;

async function tmdb<T>(path: string, params: Params = {}, revalidate = 3600): Promise<T> {
  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  const apiKey = process.env.TMDB_API_KEY;
  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set("language", "en-US");
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }
  if (!token && apiKey) url.searchParams.set("api_key", apiKey);

  // Short cooldown after repeated network failures so the keyless catalog stays fast.
  if (downUntil > Date.now()) throw new Error("TMDB temporarily unreachable");

  let res: Response;
  try {
    res = await fetch(url.toString(), {
      headers: token ? { Authorization: `Bearer ${token}`, accept: "application/json" } : { accept: "application/json" },
      next: { revalidate },
      signal: AbortSignal.timeout(6000),
    });
  } catch (e) {
    failures++;
    if (failures >= 2) downUntil = Date.now() + 5 * 60 * 1000;
    throw e;
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    if (res.status >= 500) {
      failures++;
      if (failures >= 2) downUntil = Date.now() + 5 * 60 * 1000;
    }
    throw new Error(`TMDB ${res.status} ${path}: ${text.slice(0, 200)}`);
  }
  failures = 0;
  return res.json() as Promise<T>;
}

const safe = async <T>(p: Promise<T>, fallback: T | (() => T | Promise<T>)): Promise<T> => {
  try { return await p; } catch {
    return typeof fallback === "function" ? await (fallback as () => T | Promise<T>)() : fallback;
  }
};

export const api = {
  trending: (type: "all" | "movie" | "tv" = "all", window: "day" | "week" = "week") =>
    tmdb<MediaListResponse>(`/trending/${type}/${window}`, {}, 1800),

  popularMovies: (page = 1) => tmdb<MediaListResponse>("/movie/popular", { page }),
  topRatedMovies: (page = 1) => tmdb<MediaListResponse>("/movie/top_rated", { page }),
  upcomingMovies: (page = 1) => tmdb<MediaListResponse>("/movie/upcoming", { page }),
  nowPlayingMovies: (page = 1) => tmdb<MediaListResponse>("/movie/now_playing", { page }),

  popularTv: (page = 1) => tmdb<MediaListResponse>("/tv/popular", { page }),
  topRatedTv: (page = 1) => tmdb<MediaListResponse>("/tv/top_rated", { page }),
  onTheAirTv: (page = 1) => tmdb<MediaListResponse>("/tv/on_the_air", { page }),

  movieGenres: () => tmdb<{ genres: Genre[] }>("/genre/movie/list", {}, 86400),
  tvGenres: () => tmdb<{ genres: Genre[] }>("/genre/tv/list", {}, 86400),

  movieDetail: (id: string) =>
    tmdb<MediaDetail>(`/movie/${id}`, { append_to_response: "credits,videos,similar,recommendations,images,release_dates,watch/providers" }, 3600),
  tvDetail: (id: string) =>
    tmdb<MediaDetail>(`/tv/${id}`, { append_to_response: "credits,videos,similar,recommendations,images,content_ratings,watch/providers" }, 3600),

  personDetail: (id: string) =>
    tmdb<PersonDetail>(`/person/${id}`, { append_to_response: "combined_credits" }, 3600),

  searchMulti: (query: string, page = 1) =>
    query.trim() ? tmdb<MediaListResponse>("/search/multi", { query, page, include_adult: false }) : Promise.resolve({ page: 1, results: [], total_pages: 0, total_results: 0 }),
  searchMovies: (query: string, page = 1) =>
    tmdb<MediaListResponse>("/search/movie", { query, page, include_adult: false }),
  searchTv: (query: string, page = 1) =>
    tmdb<MediaListResponse>("/search/tv", { query, page, include_adult: false }),

  discoverMovies: (params: Params) => tmdb<MediaListResponse>("/discover/movie", { include_adult: false, ...params }),
  discoverTv: (params: Params) => tmdb<MediaListResponse>("/discover/tv", { include_adult: false, ...params }),

  byGenre: (type: "movie" | "tv", genreId: string, page = 1) =>
    type === "movie"
      ? tmdb<MediaListResponse>("/discover/movie", { with_genres: genreId, page, sort_by: "popularity.desc", include_adult: false })
      : tmdb<MediaListResponse>("/discover/tv", { with_genres: genreId, page, sort_by: "popularity.desc", include_adult: false }),

  watchProviders: (type: "movie" | "tv", id: string) =>
    tmdb<WatchProvidersResponse>(`/${type}/${id}/watch/providers`, {}, 3600),

  providerList: (type: "movie" | "tv", region = "US") =>
    tmdb<{ results: ProviderOption[] }>(`/watch/providers/${type}`, { watch_region: region }, 86400),

  discoverByProvider: (type: "movie" | "tv", providerId: string, region = "US", page = 1) =>
    type === "movie"
      ? tmdb<MediaListResponse>("/discover/movie", { with_watch_providers: providerId, watch_region: region, page, sort_by: "popularity.desc", include_adult: false })
      : tmdb<MediaListResponse>("/discover/tv", { with_watch_providers: providerId, watch_region: region, page, sort_by: "popularity.desc", include_adult: false }),

  season: (tvId: string, seasonNumber: number) =>
    tmdb<SeasonDetail>(`/tv/${tvId}/season/${seasonNumber}`, {}, 3600),
};

export { safe };
