export type MediaType = "movie" | "tv";

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Favorite {
  id: string;
  user_id: string;
  media_type: MediaType;
  media_id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number | null;
  year: string | null;
  created_at: string;
}

export interface WatchlistItem {
  id: string;
  user_id: string;
  media_type: MediaType;
  media_id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number | null;
  year: string | null;
  created_at: string;
}

export interface HistoryItem {
  id: string;
  user_id: string;
  media_type: MediaType;
  media_id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number | null;
  year: string | null;
  last_seen_at: string;
}

export interface ProgressItem {
  id: string;
  user_id: string;
  media_type: MediaType;
  media_id: number;
  season: number | null;
  episode: number | null;
  position: number;
  duration: number;
  percent: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number | null;
  year: string | null;
  updated_at: string;
  server?: string | null;
  progress_key?: string | null;
}
