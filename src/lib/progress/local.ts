"use client";

import type { MediaType, ProgressItem } from "@/lib/supabase/types";
import { createClient, hasSupabaseEnv } from "@/lib/supabase/client";

const KEY = "orvix:progress:v1";
export const PROGRESS_EVENT = "orvix:progress-updated";

export type ProgressInput = {
  media_type: MediaType;
  media_id: number;
  title: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number | null;
  year?: string | null;
  season?: number | null;
  episode?: number | null;
  position: number;
  duration: number;
  percent: number;
  server?: string | null;
};

export function progressKey(type: MediaType, id: number, season?: number | null, episode?: number | null): string {
  if (type === "tv" && season && episode) return `tv:${id}:s${season}e${episode}`;
  return `${type}:${id}`;
}

function rowKey(r: Pick<ProgressItem, "media_type" | "media_id" | "season" | "episode">): string {
  return progressKey(r.media_type, r.media_id, r.season, r.episode);
}

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
    : `${m}:${String(sec).padStart(2, "0")}`;
}

export function resumeHref(
  row: Pick<ProgressItem, "media_type" | "media_id" | "season" | "episode" | "position" | "server">
): string {
  const params = new URLSearchParams();
  if (row.media_type === "tv") {
    if (row.season) params.set("s", String(row.season));
    if (row.episode) params.set("e", String(row.episode));
  }
  if (row.position > 0) params.set("t", String(Math.floor(row.position)));
  if (row.server) params.set("server", row.server);
  params.set("resume", "1");
  return `/watch/${row.media_type}/${row.media_id}?${params.toString()}`;
}

export function getLocalProgress(): ProgressItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as ProgressItem[]) : [];
  } catch {
    return [];
  }
}

export function getLocalProgressFor(
  type: MediaType,
  id: number,
  season?: number | null,
  episode?: number | null
): ProgressItem | null {
  const rows = getLocalProgress().filter((r) => r.media_type === type && r.media_id === id);
  if (type === "tv" && season && episode) {
    const exact = rows.find((r) => r.season === season && r.episode === episode);
    if (exact) return exact;
  }
  return rows.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())[0] || null;
}

function notify() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PROGRESS_EVENT));
}

export function saveLocalProgress(input: ProgressInput): ProgressItem {
  const key = progressKey(input.media_type, input.media_id, input.season, input.episode);
  const row: ProgressItem = {
    id: key,
    user_id: "local",
    media_type: input.media_type,
    media_id: input.media_id,
    season: input.season ?? null,
    episode: input.episode ?? null,
    position: Math.max(0, Math.round(input.position)),
    duration: Math.max(0, Math.round(input.duration)),
    percent: Math.min(98, Math.max(0, Math.round(input.percent * 100) / 100)),
    title: input.title,
    poster_path: input.poster_path ?? null,
    backdrop_path: input.backdrop_path ?? null,
    vote_average: input.vote_average ?? null,
    year: input.year ?? null,
    updated_at: new Date().toISOString(),
    server: input.server ?? null,
  };
  const next = [row, ...getLocalProgress().filter((r) => r.id !== key)].slice(0, 40);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* quota / private mode */ }
  notify();
  return row;
}

export function clearLocalProgress(
  type: MediaType,
  id: number,
  season?: number | null,
  episode?: number | null
) {
  if (typeof window === "undefined") return;
  const key = season && episode ? progressKey(type, id, season, episode) : null;
  try {
    const next = getLocalProgress().filter((r) =>
      key ? r.id !== key : !(r.media_type === type && r.media_id === id)
    );
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch { /* ignore */ }
  notify();
}

export function clearProgressEverywhere(
  type: MediaType,
  id: number,
  season?: number | null,
  episode?: number | null
) {
  clearLocalProgress(type, id, season, episode);
  if (!hasSupabaseEnv()) return;
  const sb = createClient();
  void sb.auth.getUser().then(async ({ data }) => {
    if (!data.user) return;
    const key = progressKey(type, id, season, episode);
    const { error } = await sb
      .from("progress")
      .delete()
      .eq("user_id", data.user.id)
      .eq("progress_key", key);
    if (error) {
      // Backward-compatible fallback for projects that have not run the progress migration yet.
      let q = sb.from("progress").delete().eq("user_id", data.user.id).eq("media_type", type).eq("media_id", id);
      if (season && episode) q = q.eq("season", season).eq("episode", episode);
      await q;
    }
  });
}

export function mergeProgress(...lists: ProgressItem[][]): ProgressItem[] {
  const byKey = new Map<string, ProgressItem>();
  for (const row of lists.flat()) {
    const key = rowKey(row);
    const prev = byKey.get(key);
    if (!prev || new Date(row.updated_at).getTime() >= new Date(prev.updated_at).getTime()) byKey.set(key, row);
  }
  return [...byKey.values()]
    .filter((r) => r.percent >= 1 && r.percent <= 98)
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
}

export async function loadMergedProgress(userId?: string | null): Promise<ProgressItem[]> {
  const local = getLocalProgress();
  if (!hasSupabaseEnv()) return mergeProgress(local);
  const sb = createClient();
  let uid = userId ?? null;
  if (uid === null) {
    const { data } = await sb.auth.getUser();
    uid = data.user?.id ?? null;
  }
  const { data, error } = uid
    ? await sb.from("progress").select("*").eq("user_id", uid).order("updated_at", { ascending: false }).limit(40)
    : { data: [], error: null };
  if (error) return mergeProgress(local);
  const byKey = new Map<string, ProgressItem>();
  for (const r of local) byKey.set(rowKey(r), r);
  for (const r of ((data ?? []) as ProgressItem[])) {
    const key = rowKey(r);
    const prev = byKey.get(key);
    if (!prev || new Date(r.updated_at).getTime() > new Date(prev.updated_at).getTime()) {
      byKey.set(key, { ...prev, ...r, server: prev?.server ?? r.server ?? null });
    }
  }
  return mergeProgress([...byKey.values()]);
}

export async function persistProgress(input: ProgressInput): Promise<ProgressItem> {
  const row = saveLocalProgress(input);
  if (hasSupabaseEnv()) {
    const sb = createClient();
    const { data } = await sb.auth.getUser();
    if (data.user) {
      // `server` and local row id are client-only fields. Use a deterministic
      // progress_key so TV episode progress does not overwrite the whole series.
      const progressKeyValue = progressKey(row.media_type, row.media_id, row.season, row.episode);
      void sb.from("progress").upsert(
        {
          user_id: data.user.id,
          progress_key: progressKeyValue,
          media_type: row.media_type,
          media_id: row.media_id,
          season: row.season,
          episode: row.episode,
          position: row.position,
          duration: row.duration,
          percent: row.percent,
          title: row.title,
          poster_path: row.poster_path,
          backdrop_path: row.backdrop_path,
          vote_average: row.vote_average,
          year: row.year,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,progress_key" }
      );
    }
  }
  return row;
}
