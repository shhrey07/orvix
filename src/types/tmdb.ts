export type MediaType = "movie" | "tv";

export interface Genre {
  id: number;
  name: string;
}

export interface MediaItem {
  id: number;
  title?: string;
  name?: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  profile_path?: string | null;
  vote_average: number;
  vote_count: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
  genres?: Genre[];
  media_type?: MediaType | "person";
  popularity: number;
  adult?: boolean;
  original_language?: string;
  original_title?: string;
  original_name?: string;
  hindiDub?: boolean;
  dubbed?: boolean;
  audioLanguages?: string[];
  imdbScore?: number;
}

export interface MediaListResponse {
  page: number;
  results: MediaItem[];
  total_pages: number;
  total_results: number;
  hasNext?: boolean;
}

export interface CastMember {
  id: number;
  name: string;
  character?: string;
  job?: string;
  profile_path: string | null;
  known_for_department?: string;
}

export interface Video {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
  official: boolean;
}

export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
  display_priority?: number;
}

export interface RegionProviders {
  link?: string;
  flatrate?: WatchProvider[];
  rent?: WatchProvider[];
  buy?: WatchProvider[];
  free?: WatchProvider[];
  ads?: WatchProvider[];
}

export interface WatchProvidersResponse {
  id: number;
  results: Record<string, RegionProviders>;
}

export interface ProviderOption {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
  display_priority?: number;
}

export interface SeasonDetail {
  id: number;
  season_number: number;
  name: string;
  overview?: string;
  air_date?: string;
  poster_path: string | null;
  episodes: Episode[];
}

export interface Episode {
  id: number;
  episode_number: number;
  season_number: number;
  name: string;
  overview: string;
  still_path: string | null;
  runtime?: number | null;
  vote_average?: number;
  air_date?: string;
}

export interface MediaDetail extends MediaItem {
  imdb_id?: string;
  tagline?: string;
  runtime?: number;
  episode_run_time?: number[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  status?: string;
  genres: Genre[];
  credits?: { cast: CastMember[]; crew: CastMember[] };
  videos?: { results: Video[] };
  similar?: MediaListResponse;
  recommendations?: MediaListResponse;
  images?: { backdrops: { file_path: string }[]; logos: { file_path: string }[] };
  content_ratings?: { results: { iso_3166_1: string; rating: string }[] };
  release_dates?: { results: { iso_3166_1: string; release_dates: { certification: string }[] }[] };
  "watch/providers"?: WatchProvidersResponse;
  seasons?: { season_number: number; name: string; episode_count: number; poster_path: string | null; air_date?: string }[];
}

export interface PersonDetail {
  id: number;
  name: string;
  biography: string;
  profile_path: string | null;
  birthday?: string;
  place_of_birth?: string;
  known_for_department?: string;
  combined_credits?: { cast: MediaItem[]; crew: MediaItem[] };
}
