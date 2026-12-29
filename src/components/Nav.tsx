"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Menu,
  X,
  Film,
  Bookmark,
  User,
  LogOut,
  Clapperboard,
  Tv,
  Play,
  Settings,
  Globe,
  Sparkles,
  BookOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient, hasSupabaseEnv } from "@/lib/supabase/client";
import { CatMark } from "./SplashScreen";
import type { User as SupaUser } from "@supabase/supabase-js";

const links = [
  { href: "/", label: "Home" },
  { href: "/movie", label: "Movies" },
  { href: "/tv", label: "Series" },
  { href: "/anime", label: "AniOrvix" },
  { href: "/manga", label: "Manga" },
  { href: "/schedule", label: "Schedule" },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const isAnime = pathname.startsWith("/anime") || pathname.startsWith("/manga");

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState("");
  const [user, setUser] = useState<SupaUser | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const configured = hasSupabaseEnv();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    const id = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!configured) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, [configured]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setMobileOpen(false);
      setMenuOpen(false);
    });
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const v = q.trim();
    if (!v) return;
    router.push(`/search?q=${encodeURIComponent(v)}`);
    setSearchOpen(false);
    setMobileOpen(false);
  };

  const signOut = async () => {
    if (!configured) return;
    const supabase = createClient();
    await supabase.auth.signOut();
    setMenuOpen(false);
    router.refresh();
  };

  const isActive = (href: string) => {
    const base = href.split("?")[0];
    return base === "/" ? pathname === "/" : pathname.startsWith(base);
  };

  return (
    <>
      <header
        className={cn(
          "fixed top-0 inset-x-0 z-50 transition-all duration-500",
          scrolled
            ? "bg-[#060607]/85 backdrop-blur-xl"
            : "bg-gradient-to-b from-[#060607]/85 via-[#060607]/35 to-transparent"
        )}
      >
        <div className="px-[var(--pad)] flex items-center justify-between xl:grid xl:grid-cols-[1fr_auto_1fr] h-[72px] md:h-[78px] gap-4">
          {/* Left: MoviGato-style Cat Mark + ORVIX / ANIORVIX wordmark */}
          <div className="flex items-center shrink-0">
            <Link
              href="/"
              onClick={() => {
                setMobileOpen(false);
                setMenuOpen(false);
                setSearchOpen(false);
                if (pathname === "/") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className="relative z-20 inline-flex items-center gap-2.5 group whitespace-nowrap cursor-pointer select-none"
              aria-label="Orvix home"
            >
              <CatMark className="pointer-events-none w-10 md:w-11 h-auto text-white shrink-0 transition-transform duration-300 group-hover:scale-105" />
              <span className="pointer-events-none text-[14px] md:text-[15px] font-semibold tracking-[0.26em] uppercase text-white">
                {isAnime ? (
                  <>
                    <span className="text-[#ffb8d4]">ANI</span>ORVIX
                  </>
                ) : (
                  "ORVIX"
                )}
              </span>
            </Link>
          </div>

          {/* Center: MoviGato-style Floating Pill Navbar with Gliding Indicator */}
          <nav className="hidden lg:flex items-center pill shrink-0" aria-label="Primary">
            {links.map((l) => {
              const active = isActive(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  style={active ? { color: "#000000" } : undefined}
                  className={cn(
                    "relative px-4 py-1.5 text-[13px] rounded-full transition-colors duration-200 whitespace-nowrap isolate",
                    active ? "text-black font-semibold" : "text-[#d2d2d7] font-medium hover:text-white"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-glide"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white z-0"
                    />
                  )}
                  <span className="relative z-10">{l.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Circular Search + My List + User */}
          <div className="flex items-center justify-end gap-2 shrink-0">
            <div className="hidden md:block">
              <AnimatePresence initial={false}>
                {searchOpen ? (
                  <motion.form
                    key="search"
                    initial={{ width: 42, opacity: 0 }}
                    animate={{ width: 260, opacity: 1 }}
                    exit={{ width: 42, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    onSubmit={submitSearch}
                    className="relative flex items-center"
                  >
                    <Search size={15} className="absolute left-3.5 text-[#8f8f98]" />
                    <input
                      ref={inputRef}
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      onBlur={() => {
                        if (!q) setSearchOpen(false);
                      }}
                      placeholder="Search titles, anime..."
                      className="w-full h-10 pl-9 pr-9 rounded-full bg-[#111113]/90 border border-white/15 text-sm text-white placeholder:text-[#8f8f98] focus:outline-none focus:border-white/40 backdrop-blur-md"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setQ("");
                      }}
                      className="absolute right-2.5 p-1 text-[#8f8f98] hover:text-white"
                      aria-label="Close search"
                    >
                      <X size={14} />
                    </button>
                  </motion.form>
                ) : (
                  <motion.button
                    key="icon"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setSearchOpen(true)}
                    className="w-10 h-10 inline-flex items-center justify-center rounded-full bg-white/[0.08] border border-white/10 text-white/90 hover:text-white hover:bg-white/[0.16] backdrop-blur-md transition-all"
                    aria-label="Open search"
                  >
                    <Search size={17} />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            <button
              onClick={() => {
                setSearchOpen((s) => !s);
                setMobileOpen(false);
              }}
              className="md:hidden w-10 h-10 inline-flex items-center justify-center rounded-full bg-white/[0.08] border border-white/10 text-white/90 hover:bg-white/[0.16]"
              aria-label="Search"
            >
              <Search size={18} />
            </button>

            <Link
              href="/library"
              className={cn(
                "w-10 h-10 inline-flex items-center justify-center rounded-full border backdrop-blur-md transition-all",
                pathname.startsWith("/library")
                  ? "bg-white text-black border-white"
                  : "bg-white/[0.08] border-white/10 text-white/90 hover:text-white hover:bg-white/[0.16]"
              )}
              aria-label="My List"
              title="My List"
            >
              <Bookmark size={16} />
            </Link>

            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((v) => !v)}
                  className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-black text-sm font-bold border border-white/20 hover:scale-105 transition-transform"
                  aria-label="User menu"
                  aria-expanded={menuOpen}
                >
                  {(user.user_metadata?.full_name?.[0] || user.email?.[0] || "U").toUpperCase()}
                </button>
                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.96 }}
                      transition={{ duration: 0.18 }}
                      className="absolute right-0 top-full mt-3 w-56 rounded-2xl glass p-2 shadow-2xl z-50"
                    >
                      <div className="px-3 py-2.5 border-b border-white/10 mb-1">
                        <p className="text-sm font-medium text-white truncate">
                          {user.user_metadata?.full_name || "Your account"}
                        </p>
                        <p className="text-xs text-[#a1a1a1] truncate">{user.email}</p>
                      </div>
                      <Link href="/library" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-[#d2d2d7] hover:bg-white/[0.06]">
                        <Play size={16} className="text-white" /> Continue watching
                      </Link>
                      <Link href="/library?tab=watchlist" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-[#d2d2d7] hover:bg-white/[0.06]">
                        <Bookmark size={16} className="text-white" /> Watchlist
                      </Link>
                      <Link href="/library?tab=favorites" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-[#d2d2d7] hover:bg-white/[0.06]">
                        <Sparkles size={16} className="text-white" /> Favorites
                      </Link>
                      <Link href="/settings" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-[#d2d2d7] hover:bg-white/[0.06]">
                        <Settings size={16} className="text-white" /> Account settings
                      </Link>
                      <button onClick={signOut} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-[#d2d2d7] hover:bg-white/[0.06]">
                        <LogOut size={16} className="text-[#a1a1a1]" /> Sign out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/[0.08] border border-white/10 text-white/90 hover:text-white hover:bg-white/[0.16] backdrop-blur-md transition-all"
                aria-label="Sign in"
                title="Sign in"
              >
                <User size={17} />
              </Link>
            )}

            <button
              onClick={() => {
                setMobileOpen((v) => !v);
                setSearchOpen(false);
              }}
              className="lg:hidden w-10 h-10 inline-flex items-center justify-center rounded-full bg-white/[0.08] border border-white/10 text-white"
              aria-label="Menu"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden border-t border-white/[0.06] overflow-hidden bg-[#060607]/95 backdrop-blur-xl"
            >
              <form onSubmit={submitSearch} className="px-[var(--pad)] py-3">
                <div className="relative">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8f8f98]" />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search movies, TV shows, anime..."
                    autoComplete="off"
                    className="w-full h-11 pl-10 pr-4 rounded-full bg-white/[0.08] border border-white/10 text-sm text-white placeholder:text-[#8f8f98] focus:outline-none focus:border-white/40"
                  />
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 lg:hidden"
          >
            <div className="absolute inset-0 bg-[#060607]/75 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
            <motion.nav
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              className="absolute top-0 right-0 bottom-0 w-[min(320px,85vw)] bg-[#0a0a0c] border-l border-white/[0.08] p-6 pt-24 flex flex-col gap-2"
            >
              {links.map((l) => {
                const active = isActive(l.href);
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-xl text-[0.95rem] font-medium transition-colors",
                      active ? "text-black bg-white font-semibold" : "text-[#d2d2d7] hover:text-white hover:bg-white/[0.05]"
                    )}
                  >
                    {l.label === "Home" && <Clapperboard size={18} />}
                    {l.label === "Movies" && <Film size={18} />}
                    {l.label === "Series" && <Tv size={18} />}
                    {l.label === "AniOrvix" && <Play size={18} />}
                    {l.label === "Manga" && <BookOpen size={18} />}
                    {l.label === "Schedule" && <Globe size={18} />}
                    {l.label}
                  </Link>
                );
              })}

              <div className="mt-auto pt-6 border-t border-white/[0.08]">
                <p className="text-[11px] text-[#8f8f98] mb-4 text-center">
                  Created by <span className="text-white font-semibold">Shhrey</span>
                </p>
                {!user ? (
                  <Link href="/login" className="btn primary w-full">
                    <User size={17} /> Sign in
                  </Link>
                ) : (
                  <button onClick={signOut} className="btn w-full">
                    <LogOut size={17} /> Sign out
                  </button>
                )}
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
