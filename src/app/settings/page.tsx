"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { User, ShieldCheck, Play, Bookmark, Sparkles, LogOut, ArrowRight, Settings } from "lucide-react";
import { createClient, hasSupabaseEnv } from "@/lib/supabase/client";
import { loadLibrary } from "@/lib/supabase/library";
import { formatClock } from "@/lib/progress/local";
import { cn } from "@/lib/utils";

export default function SettingsPage() {
  const configured = hasSupabaseEnv();
  const [user, setUser] = useState<{ email?: string | null; user_metadata?: { full_name?: string | null } } | null>(null);
  const [loading, setLoading] = useState(true);
  const [lib, setLib] = useState<{ favorites: unknown[]; watchlist: unknown[]; history: unknown[] } | null>(null);
  const [theme, setTheme] = useState<"dark" | "light" | "system">("dark");

  useEffect(() => {
    const load = async () => {
      if (configured) {
        const sb = createClient();
        const { data } = await sb.auth.getUser();
        setUser(data.user);
        if (data.user) {
          const l = await loadLibrary(data.user.id);
          setLib(l);
        }
      }
      setLoading(false);
    };
    void load();
  }, [configured]);

  if (loading) {
    return (
      <div className="container-shell min-h-[70svh] flex flex-col items-center justify-center pt-32">
        <div className="flex items-center gap-2 text-xs text-[#5ea9ff]">
          <Settings size={16} className="animate-spin" />
          <span>Loading settings...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container-shell pt-32 pb-16 md:pt-36">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-8 mb-10">
        <div>
          <p className="section-kicker mb-3">Account</p>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-white tracking-tight">Settings</h1>
        </div>
        <Link href="/" className="btn-secondary !h-10 !px-5 text-xs">
          <ArrowRight size={14} className="-mr-1" /> Back to browse
        </Link>
      </div>

      {!configured && (
        <div className="glass rounded-3xl p-10 md:p-14 text-center mb-12 shadow-[0_30px_80px_rgba(0,0,0,0.4)]">
          <ShieldCheck size={40} className="mx-auto text-[#5ea9ff] mb-6" />
          <h2 className="text-2xl font-bold text-white mb-3">Supabase not configured</h2>
          <p className="text-[#9fb2cf] text-sm leading-7 max-w-md mx-auto">
            User accounts, watchlist, favorites and continue-watching sync require Supabase credentials. Add
            <code className="text-[#5ea9ff]">NEXT_PUBLIC_SUPABASE_URL</code> and
            <code className="text-[#5ea9ff]">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> to <code className="text-[#5ea9ff]">.env.local</code> to enable them.
          </p>
        </div>
      )}

      {user && (
        <>
          <section className="glass rounded-3xl p-6 md:p-8 mb-10 shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
            <div className="flex flex-col md:flex-row items-start justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#5ea9ff] to-[#2563eb] flex items-center justify-center text-white font-bold text-xl shadow-[0_10px_30px_rgba(94,169,255,0.4)]">
                  {(user.user_metadata?.full_name?.[0] || user.email?.[0] || "U").toUpperCase()}
                </div>
                <div>
                  <p className="text-white font-semibold">{user.user_metadata?.full_name || "Your account"}</p>
                  <p className="text-xs text-[#8fa3c2]">{user.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#6b7a8f]">
                <ShieldCheck size={14} className="text-emerald-400" />
                <span>Secure session with Supabase Auth</span>
              </div>
            </div>
          </section>

          <section className="glass rounded-3xl p-6 md:p-8 mb-10 shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="section-kicker mb-1">Library</p>
                <h3 className="text-white font-semibold text-lg">Your collection</h3>
              </div>
              <Link href="/library" className="btn-secondary !h-9 !px-4 text-xs">
                Open library <ArrowRight size={14} className="-mr-1" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                <div className="flex items-center gap-3 mb-3">
                  <Bookmark size={20} className="text-[#5ea9ff]" />
                  <span className="text-xs font-semibold text-white uppercase tracking-wider">Watchlist</span>
                </div>
                <p className="text-2xl font-bold text-white">{lib?.watchlist.length ?? 0}</p>
                <p className="text-xs text-[#8fa3c2] mt-1">Titles you want to watch</p>
              </div>
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                <div className="flex items-center gap-3 mb-3">
                  <Sparkles size={20} className="text-[#ff6b7a]" />
                  <span className="text-xs font-semibold text-white uppercase tracking-wider">Favorites</span>
                </div>
                <p className="text-2xl font-bold text-white">{lib?.favorites.length ?? 0}</p>
                <p className="text-xs text-[#8fa3c2] mt-1">Titles you love</p>
              </div>
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.05]">
                <div className="flex items-center gap-3 mb-3">
                  <Play size={20} className="text-[#8bc7ff]" />
                  <span className="text-xs font-semibold text-white uppercase tracking-wider">History</span>
                </div>
                <p className="text-2xl font-bold text-white">{lib?.history.length ?? 0}</p>
                <p className="text-xs text-[#8fa3c2] mt-1">Recently viewed</p>
              </div>
            </div>
          </section>

          <section className="glass rounded-3xl p-6 md:p-8 mb-10 shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="section-kicker mb-1">Appearance</p>
                <h3 className="text-white font-semibold text-lg">Theme</h3>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {["dark", "light", "system"].map((t) => (
                <button
                  key={t}
                  onClick={() => setTheme(t as any)}
                  className={cn(
                    "flex flex-col items-center gap-2 p-4 rounded-xl transition-all border",
                    theme === t
                      ? "bg-gradient-to-r from-[#4e9fff]/20 to-[#2563eb]/20 text-white border-[#5ea9ff]/50 shadow-[0_0_0_1px_rgba(94,169,255,0.2)]"
                      : "bg-white/[0.03] border-white/[0.06] text-[#a9bad6] hover:text-white hover:bg-white/[0.06]"
                  )}
                >
                  <Settings size={20} className={theme === t ? "text-[#5ea9ff]" : "text-[#6b7a8f]"} />
                  <span className="text-sm font-medium capitalize">{t}</span>
                </button>
              ))}
            </div>
            <p className="mt-4 text-xs text-[#6b7a8f]">
              Theme is controlled via the header toggle. Your choice persists across visits.
            </p>
          </section>

          <div className="mt-6 flex justify-end">
            <button
              onClick={async () => {
                const sb = createClient();
                await sb.auth.signOut();
                window.location.href = "/";
              }}
              className="flex items-center gap-2 text-xs font-medium text-[#ff9ca8] hover:text-[#ff6b7a] transition-colors"
            >
              <LogOut size={16} /> Sign out
            </button>
          </div>
        </>
      )}
    </div>
  );
}