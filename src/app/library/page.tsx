"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";
import { Heart, Bookmark, History, Star, Trash2, ArrowRight, User, Loader2, PlayCircle } from "lucide-react";
import { createClient, hasSupabaseEnv } from "@/lib/supabase/client";
import { loadLibrary, loadProgress, clearProgress } from "@/lib/supabase/library";
import { PROGRESS_EVENT, loadMergedProgress, resumeHref, formatClock, clearProgressEverywhere } from "@/lib/progress/local";
import type { Favorite, HistoryItem, WatchlistItem, ProgressItem } from "@/lib/supabase/types";
import { IMG } from "@/lib/tmdb/config";
import { cn, formatDate } from "@/lib/utils";

type Row = Favorite | WatchlistItem | HistoryItem | ProgressItem;

function LibraryContent() {
  const params = useSearchParams();
  const tab = (["favorites", "watchlist", "history", "progress"].includes(params.get("tab") || "") ? params.get("tab") : "favorites") as "favorites" | "watchlist" | "history" | "progress";
  const configured = hasSupabaseEnv();
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [progress, setProgress] = useState<ProgressItem[]>([]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const prog = await loadMergedProgress();
      if (!active) return;
      setProgress(prog);
      if (!configured) {
        setLoading(false);
        return;
      }
      const sb = createClient();
      const { data } = await sb.auth.getUser();
      const uid = data.user?.id;
      if (!uid) {
        setLoading(false);
        return;
      }
      const lib = await loadLibrary(uid);
      if (!active) return;
      setUserId(uid);
      setFavorites(lib.favorites);
      setWatchlist(lib.watchlist);
      setHistory(lib.history);
      setLoading(false);
    };
    void load();
    window.addEventListener(PROGRESS_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      active = false;
      window.removeEventListener(PROGRESS_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, [configured]);

  const remove = async (kind: "favorites" | "watchlist", row: Row) => {
    if (!userId) return;
    const sb = createClient();
    if (kind === "favorites") {
      setFavorites((f) => f.filter((x) => x.id !== row.id));
      await sb.from("favorites").delete().eq("id", row.id);
    } else {
      setWatchlist((w) => w.filter((x) => x.id !== row.id));
      await sb.from("watchlist").delete().eq("id", row.id);
    }
  };

  const removeProgress = async (row: ProgressItem) => {
    setProgress((p) => p.filter((x) => x.id !== row.id));
    clearProgressEverywhere(row.media_type, row.media_id, row.season, row.episode);
    if (userId) await clearProgress(userId, row.media_type, row.media_id);
  };

  const tabs = [
    { key: "favorites" as const, label: "Favorites", icon: Heart, count: favorites.length },
    { key: "watchlist" as const, label: "Watchlist", icon: Bookmark, count: watchlist.length },
    { key: "history" as const, label: "History", icon: History, count: history.length },
    { key: "progress" as const, label: "Continue watching", icon: PlayCircle, count: progress.length },
  ];
  const list: Row[] = tab === "favorites" ? favorites : tab === "watchlist" ? watchlist : tab === "history" ? history : progress;

  return (
    <div className="container-shell pt-32 pb-16 md:pt-36">
      <p className="section-kicker mb-3">Your space</p>
      <h1 className="font-display text-4xl md:text-5xl font-bold text-white tracking-tight">My Library</h1>
      <p className="mt-3 text-[#a4b8d6] text-sm md:text-base">Favorites, watchlist and everything you&apos;ve viewed, all in one place.</p>

      {(!configured || !userId) && !progress.length && !loading ? (
        configured ? (
          <div className="glass rounded-3xl p-10 md:p-14 mt-10 text-center">
            <User size={34} className="mx-auto text-[#7fb5ff] mb-4" />
            <h2 className="text-2xl font-bold text-white">Sign in to your library</h2>
            <p className="mt-3 text-[#9fb2cf]">Keep your favorites, watchlist and viewing history synced across devices.</p>
            <Link href="/login?next=/library" className="btn-primary mt-7">Sign in or create account <ArrowRight size={16} /></Link>
          </div>
        ) : (
          <div className="glass rounded-3xl p-10 md:p-14 mt-10 text-center">
            <User size={34} className="mx-auto text-[#7fb5ff] mb-4" />
            <h2 className="text-2xl font-bold text-white">Continue watching is saved on this device</h2>
            <p className="mt-3 text-[#9fb2cf] max-w-md mx-auto leading-7">
              Your playback position is saved automatically as you watch. Connect Supabase to sync favorites, watchlist and progress across devices.
            </p>
            <Link href="/" className="btn-primary mt-7">Explore titles <ArrowRight size={16} /></Link>
          </div>
        )
      ) : (
        <>
          <div className="mt-9 flex flex-wrap gap-2">
            {tabs.map((t) => (
              <Link key={t.key} href={`/library?tab=${t.key}`} className={cn(
                "inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold transition-all",
                tab === t.key ? "bg-white text-black shadow-[0_8px_24px_rgba(0,0,0,0.35)]" : "text-[#a1a1a1] bg-white/[0.04] border border-white/[0.08] hover:text-white hover:bg-white/[0.06]"
              )}>
                <t.icon size={16} /> {t.label}
                <span className="ml-0.5 px-2 py-0.5 rounded-full text-[11px] bg-black/20">{t.count}</span>
              </Link>
            ))}
          </div>

          {loading ? (
            <div className="mt-10 flex items-center justify-center py-20 text-[#9fb2cf] gap-3"><Loader2 size={22} className="animate-spin text-[#7fc0ff]" /> Loading your library...</div>
          ) : list.length > 0 ? (
            <div className="mt-9 grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
              {list.map((row, i) => (
                <motion.div key={row.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.3) }}
                  className="group glass rounded-2xl overflow-hidden flex gap-3 p-3 hover:border-[#5ea9ff]/35 transition-all">
                  <Link href={tab === "progress" ? resumeHref(row as ProgressItem) : `/${row.media_type}/${row.media_id}`} className="relative w-20 sm:w-24 aspect-[2/3] rounded-xl overflow-hidden bg-[#101a2e] shrink-0">
                    {IMG.poster(row.poster_path, "w342") ? (
                      <Image src={IMG.poster(row.poster_path, "w342")!} alt={row.title} fill sizes="120px" className="object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#5c7ba8] text-xs p-2 text-center">{row.title}</div>
                    )}
                  </Link>
                  <div className="flex-1 min-w-0 flex flex-col py-1">
                    <Link href={tab === "progress" ? resumeHref(row as ProgressItem) : `/${row.media_type}/${row.media_id}`} className="text-white font-semibold text-sm leading-snug line-clamp-2 hover:text-[#8bc7ff] transition-colors">{row.title}</Link>
                    <div className="mt-2 flex items-center gap-2 text-xs text-[#95abc8]">
                      <span className="uppercase font-bold text-[10px] text-[#8ec4ff]">{row.media_type}</span>
                      {row.year && <span>· {row.year}</span>}
                      {row.vote_average ? <span className="inline-flex items-center gap-1"><Star size={11} className="fill-[#7ec8ff] text-[#7ec8ff]" />{Number(row.vote_average).toFixed(1)}</span> : null}
                    </div>
                    {tab === "progress" ? (
                      <div className="mt-auto pt-3">
                        <div className="flex items-center justify-between text-[11px] text-[#9fb2cf] mb-1.5">
                          <span>
                            Resume at {formatClock((row as ProgressItem).position)}
                            {(row as ProgressItem).media_type === "tv" && (row as ProgressItem).season && (row as ProgressItem).episode
                              ? ` · S${(row as ProgressItem).season}E${(row as ProgressItem).episode}` : ""}
                          </span>
                          <span>{Math.round((row as ProgressItem).percent)}%</span>
                        </div>
                        <div className="h-1 rounded-full bg-white/15 overflow-hidden">
                          <div className="h-full rounded-full bg-gradient-to-r from-[#6bb8ff] to-[#2f6fff]" style={{ width: `${Math.min(100, (row as ProgressItem).percent)}%` }} />
                        </div>
                      </div>
                    ) : (
                      <p className="mt-auto text-[11px] text-[#7d94b4] pt-3">
                        {tab === "history" ? `Viewed ${formatDate((row as HistoryItem).last_seen_at)}` : `Added ${formatDate("created_at" in row ? row.created_at : "")}`}
                      </p>
                    )}
                    {tab !== "history" && (
                      <button onClick={() => tab === "progress" ? removeProgress(row as ProgressItem) : remove(tab as "favorites" | "watchlist", row)} className="self-start mt-2 inline-flex items-center gap-1 text-[11px] text-[#8fa5c4] hover:text-[#ff8b99] transition-colors">
                        <Trash2 size={12} /> Remove
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="glass rounded-2xl p-12 text-center mt-9">
              <p className="text-white text-lg font-semibold">Nothing here yet</p>
              <p className="mt-2 text-[#9fb2cf] text-sm">Explore titles and save them to build your collection.</p>
              <Link href="/" className="btn-secondary mt-6">Browse titles <ArrowRight size={15} /></Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function LibraryPage() {
  return <Suspense fallback={<div className="min-h-screen" />}><LibraryContent /></Suspense>;
}
