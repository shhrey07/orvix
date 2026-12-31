"use client";

import { createClient, hasSupabaseEnv } from "./client";
import type { Favorite, HistoryItem, WatchlistItem, ProgressItem, MediaType } from "./types";
import type { MediaItem } from "@/types/tmdb";
import { getTitle, getYear } from "@/lib/tmdb/config";

function toRow(userId: string, type: MediaType, item: MediaItem) {
  return {
    user_id: userId,
    media_type: type,
    media_id: item.id,
    title: getTitle(item),
    poster_path: item.poster_path ?? null,
    backdrop_path: item.backdrop_path ?? null,
    vote_average: item.vote_average ?? null,
    year: getYear(item) || null,
  };
}

export type LibraryState = {
  favorites: Favorite[];
  watchlist: WatchlistItem[];
  history: HistoryItem[];
};

export async function loadLibrary(userId: string): Promise<LibraryState> {
  if (!hasSupabaseEnv()) return { favorites: [], watchlist: [], history: [] };
  const sb = createClient();
  const [f, w, h] = await Promise.all([
    sb.from("favorites").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    sb.from("watchlist").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    sb.from("history").select("*").eq("user_id", userId).order("last_seen_at", { ascending: false }).limit(100),
  ]);
  if (f.error) console.error("favorites", f.error.message);
  if (w.error) console.error("watchlist", w.error.message);
  if (h.error) console.error("history", h.error.message);
  return {
    favorites: (f.data ?? []) as Favorite[],
    watchlist: (w.data ?? []) as WatchlistItem[],
    history: (h.data ?? []) as HistoryItem[],
  };
}

export async function toggleFavorite(userId: string, type: MediaType, item: MediaItem): Promise<boolean> {
  const sb = createClient();
  const existing = await sb.from("favorites").select("id").eq("user_id", userId).eq("media_type", type).eq("media_id", item.id).maybeSingle();
  if (existing.data) {
    await sb.from("favorites").delete().eq("id", existing.data.id);
    return false;
  }
  const { error } = await sb.from("favorites").upsert(toRow(userId, type, item), { onConflict: "user_id,media_type,media_id" });
  if (error) throw error;
  return true;
}

export async function toggleWatchlist(userId: string, type: MediaType, item: MediaItem): Promise<boolean> {
  const sb = createClient();
  const existing = await sb.from("watchlist").select("id").eq("user_id", userId).eq("media_type", type).eq("media_id", item.id).maybeSingle();
  if (existing.data) {
    await sb.from("watchlist").delete().eq("id", existing.data.id);
    return false;
  }
  const { error } = await sb.from("watchlist").upsert(toRow(userId, type, item), { onConflict: "user_id,media_type,media_id" });
  if (error) throw error;
  return true;
}

export async function recordView(userId: string, type: MediaType, item: MediaItem) {
  const sb = createClient();
  const { error } = await sb.from("history").upsert(
    { ...toRow(userId, type, item), last_seen_at: new Date().toISOString() },
    { onConflict: "user_id,media_type,media_id" }
  );
  if (error) console.error("history", error.message);
}

export async function loadProgress(userId: string): Promise<ProgressItem[]> {
  if (!hasSupabaseEnv()) return [];
  const sb = createClient();
  const { data, error } = await sb.from("progress")
    .select("*").eq("user_id", userId).order("updated_at", { ascending: false }).limit(20);
  if (error) { console.error("progress", error.message); return []; }
  return (data ?? []) as ProgressItem[];
}

export async function saveProgress(
  userId: string,
  type: MediaType,
  item: MediaItem,
  p: { position: number; duration: number; percent: number; season?: number | null; episode?: number | null }
) {
  if (!hasSupabaseEnv() || p.percent < 1 || p.percent > 98) return;
  const sb = createClient();
  const key = type === "tv" && p.season && p.episode
    ? `tv:${item.id}:s${p.season}e${p.episode}`
    : `${type}:${item.id}`;
  const { error } = await sb.from("progress").upsert(
    {
      ...toRow(userId, type, item),
      progress_key: key,
      season: p.season ?? null,
      episode: p.episode ?? null,
      position: p.position,
      duration: p.duration,
      percent: p.percent,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,progress_key" }
  );
  if (error) console.error("progress", error.message);
}

export async function clearProgress(userId: string, type: MediaType, mediaId: number) {
  if (!hasSupabaseEnv()) return;
  const sb = createClient();
  await sb.from("progress").delete().eq("user_id", userId).eq("media_type", type).eq("media_id", mediaId);
}
