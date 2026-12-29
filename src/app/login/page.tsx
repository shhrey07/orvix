"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Clapperboard, Mail, Lock, ArrowRight, Loader2, Sparkles, User } from "lucide-react";
import { createClient, hasSupabaseEnv } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/library";
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const configured = hasSupabaseEnv();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configured) { setError("Supabase is not configured yet. Add your keys to .env.local to enable accounts."); return; }
    setLoading(true); setError(null); setMessage(null);
    try {
      const sb = createClient();
      if (mode === "signin") {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push(next);
        router.refresh();
      } else {
        const { data, error } = await sb.auth.signUp({
          email, password,
          options: { data: { full_name: name }, emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
        });
        if (error) throw error;
        if (data.session) { router.push(next); router.refresh(); }
        else setMessage("Check your inbox to confirm your email, then sign in.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally { setLoading(false); }
  };

  return (
    <div className="relative min-h-[calc(100vh-72px)] flex items-center justify-center px-4 py-28">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-[#3b82f6]/15 blur-[120px] rounded-full pointer-events-none" />
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-md glass rounded-[28px] p-8 md:p-10 shadow-[0_30px_90px_rgba(0,0,0,0.5)]"
      >
        <div className="flex flex-col items-center text-center mb-8">
          <Link href="/" className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#6bb8ff] to-[#1f5eff] flex items-center justify-center shadow-[0_10px_32px_rgba(46,111,255,0.45)] mb-5">
            <Clapperboard size={22} className="text-white" />
          </Link>
          <h1 className="font-display text-3xl font-bold text-white">{mode === "signin" ? "Welcome back" : "Join Orvix"}</h1>
          <p className="mt-2 text-sm text-[#9fb2cf]">
            {mode === "signin" ? "Sign in to your personal cinema." : "Create an account to save favorites and build your watchlist."}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.07] mb-7">
          {(["signin", "signup"] as const).map((m) => (
            <button key={m} type="button" onClick={() => { setMode(m); setError(null); setMessage(null); }}
              className={`py-2.5 rounded-lg text-sm font-semibold transition-all ${mode === m ? "bg-gradient-to-r from-[#4e9fff] to-[#2f6fff] text-white shadow-lg" : "text-[#9fb2cf] hover:text-white"}`}>
              {m === "signin" ? "Sign in" : "Create account"}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label className="block text-xs font-semibold text-[#a8bddb] mb-2">Display name</label>
              <div className="relative">
                <User size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7790b3]" />
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="w-full h-12 pl-11 pr-4 rounded-xl bg-white/[0.05] border border-white/10 text-white text-sm focus:outline-none focus:border-[#5ea9ff]/60 transition-colors" />
              </div>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-[#a8bddb] mb-2">Email</label>
            <div className="relative">
              <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7790b3]" />
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full h-12 pl-11 pr-4 rounded-xl bg-white/[0.05] border border-white/10 text-white text-sm focus:outline-none focus:border-[#5ea9ff]/60 transition-colors" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#a8bddb] mb-2">Password</label>
            <div className="relative">
              <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7790b3]" />
              <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full h-12 pl-11 pr-4 rounded-xl bg-white/[0.05] border border-white/10 text-white text-sm focus:outline-none focus:border-[#5ea9ff]/60 transition-colors" />
            </div>
          </div>

          {error && <p className="text-sm text-[#ff9ca8] bg-[#ff6b7a]/10 border border-[#ff6b7a]/25 rounded-xl px-3.5 py-2.5">{error}</p>}
          {message && <p className="text-sm text-[#9fd8ff] bg-[#5ea9ff]/10 border border-[#5ea9ff]/25 rounded-xl px-3.5 py-2.5">{message}</p>}

          <button type="submit" disabled={loading} className="btn-primary w-full justify-center !h-12 mt-2">
            {loading ? <Loader2 size={18} className="animate-spin" /> : <>{mode === "signin" ? "Sign in" : "Create account"} <ArrowRight size={17} /></>}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-white/[0.07] flex items-center justify-center gap-2 text-xs text-[#8096b6]">
          <Sparkles size={13} className="text-[#7fc0ff]" /> Your library syncs securely with Supabase
        </div>
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<div className="min-h-screen" />}><LoginForm /></Suspense>;
}
