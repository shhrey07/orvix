"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Heart, Bookmark, Play, Check, Loader2, Clapperboard } from "lucide-react";
import { createClient, hasSupabaseEnv } from "@/lib/supabase/client";
import { toggleFavorite, toggleWatchlist, recordView } from "@/lib/supabase/library";
import { loadLibrary } from "@/lib/supabase/library";
import type { MediaItem } from "@/types/tmdb";
import type { MediaType } from "@/lib/supabase/types";

export function TitleActions({ type, item, trailerKey }: { type: MediaType; item: MediaItem; trailerKey?: string | null }) {
  const router = useRouter();
  const configured = hasSupabaseEnv();
  const [userId, setUserId] = useState<string | null>(null);
  const [fav, setFav] = useState(false);
  const [watch, setWatch] = useState(false);
  const [busy, setBusy] = useState<"fav" | "watch" | null>(null);
  const [openTrailer, setOpenTrailer] = useState(false);

  useEffect(() => {
    if (!configured) return;
    const sb = createClient();
    sb.auth.getUser().then(async ({ data }) => {
      const uid = data.user?.id;
      if (!uid) return;
      setUserId(uid);
      const lib = await loadLibrary(uid);
      setFav(lib.favorites.some((f) => f.media_id === item.id && f.media_type === type));
      setWatch(lib.watchlist.some((w) => w.media_id === item.id && w.media_type === type));
      await recordView(uid, type, item);
    });
  }, [configured, item.id, type]); // eslint-disable-line react-hooks/exhaustive-deps

  const requireAuth = () => {
    router.push(`/login?next=${encodeURIComponent(`/${type}/${item.id}`)}`);
  };

  const onFav = async () => {
    if (!configured || !userId) return requireAuth();
    setBusy("fav");
    try { setFav(await toggleFavorite(userId, type, item)); } finally { setBusy(null); }
  };
  const onWatch = async () => {
    if (!configured || !userId) return requireAuth();
    setBusy("watch");
    try { setWatch(await toggleWatchlist(userId, type, item)); } finally { setBusy(null); }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Link href={`/watch/${type}/${item.id}`} className="btn-primary">
          <Clapperboard size={17} /> Watch now
        </Link>
        {trailerKey && (
          <button onClick={() => setOpenTrailer(true)} className="btn-secondary">
            <Play size={16} className="fill-current" /> Trailer
          </button>
        )}
        <button onClick={onFav} className={`btn-secondary ${fav ? "!border-[#ff7b8b]/50 !bg-[#ff6b7a]/15 !text-[#ffc2c9]" : ""}`}>
          {busy === "fav" ? <Loader2 size={17} className="animate-spin" /> : <Heart size={17} className={fav ? "fill-current text-[#ff6b7a]" : ""} />}
          {fav ? "Favorited" : "Favorite"}
        </button>
        <button onClick={onWatch} className={`btn-secondary ${watch ? "!border-[#5ea9ff]/50 !bg-[#5ea9ff]/15 !text-[#b7d9ff]" : ""}`}>
          {busy === "watch" ? <Loader2 size={17} className="animate-spin" /> : watch ? <Check size={17} className="text-[#7fc0ff]" /> : <Bookmark size={17} />}
          {watch ? "In watchlist" : "Add to watchlist"}
        </button>
        {!configured && (
          <Link href="/login" className="text-xs text-[#8fa8c9] hover:text-white underline underline-offset-4 ml-1">
            Connect Supabase to sync
          </Link>
        )}
      </div>

      {openTrailer && trailerKey && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          onClick={() => setOpenTrailer(false)}
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-xl flex items-center justify-center p-4 md:p-10"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl aspect-video rounded-2xl overflow-hidden border border-white/15 shadow-2xl bg-black"
          >
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${trailerKey}?autoplay=1&rel=0`}
              title="Trailer"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full"
            />
          </motion.div>
        </motion.div>
      )}
    </>
  );
}
