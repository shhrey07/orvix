"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Send, Users, X } from "lucide-react";
import { createClient, hasSupabaseEnv } from "@/lib/supabase/client";
import type { RealtimeChannel, RealtimePresenceState } from "@supabase/supabase-js";

export type WatchSyncPayload = {
  mediaKey: string;
  position: number;
  duration: number;
  playing: boolean;
  season?: number;
  episode?: number;
  server?: string | null;
};

export type ChatPayload = {
  id: string;
  name: string;
  text: string;
  sentAt: number;
};

type Props = {
  open: boolean;
  onClose: () => void;
  mediaKey: string;
  type: "movie" | "tv";
  mediaId: number;
  title: string;
  season?: number;
  episode?: number;
  server?: string | null;
  getPosition: () => number;
  getDuration: () => number;
  isStarted: () => boolean;
  getPlaying: () => boolean;
  onSync: (payload: WatchSyncPayload) => void;
};

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function makeCode(length = 6) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export function WatchTogether({
  open,
  onClose,
  mediaKey,
  type,
  mediaId,
  title,
  season,
  episode,
  server,
  getPosition,
  getDuration,
  isStarted,
  getPlaying,
  onSync,
}: Props) {
  const [code, setCode] = useState("");
  const [role, setRole] = useState<"host" | "guest" | null>(null);
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState(false);
  const [members, setMembers] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatPayload[]>([]);
  const [draft, setDraft] = useState("");
  const [displayName, setDisplayName] = useState("Guest");
  const channelRef = useRef<RealtimeChannel | null>(null);
  const presenceKeyRef = useRef("");
  const roleRef = useRef<"host" | "guest" | null>(null);

  useEffect(() => { roleRef.current = role; }, [role]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("orvix:watch-name")?.trim();
      setDisplayName(saved || "Guest");
    } catch {
      setDisplayName("Guest");
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("room")?.replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 8);
    if (requested && !code) void connect(requested, "guest");
  }, [open, code]);

  useEffect(() => {
    if (!channelRef.current || roleRef.current !== "host") return;
    const interval = window.setInterval(() => {
      if (!isStarted()) return;
      void channelRef.current?.send({
        type: "broadcast",
        event: "sync",
        payload: {
          mediaKey,
          position: getPosition(),
          duration: getDuration(),
          playing: getPlaying(),
          season,
          episode,
          server,
        } satisfies WatchSyncPayload,
      });
    }, 3000);
    return () => window.clearInterval(interval);
  }, [role, mediaKey, season, episode, server, getPosition, getDuration, getPlaying, isStarted]);

  useEffect(() => () => {
    if (channelRef.current) void channelRef.current.unsubscribe();
  }, []);

  const connect = async (roomCode: string, nextRole: "host" | "guest") => {
    if (!hasSupabaseEnv()) {
      setStatus("Connect Supabase to enable Watch Together.");
      return;
    }

    if (channelRef.current) await channelRef.current.unsubscribe();

    const normalized = roomCode.replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 8);
    if (normalized.length < 4) {
      setStatus("Enter at least 4 characters.");
      return;
    }

    const supabase = createClient();
    if (!presenceKeyRef.current) {
      presenceKeyRef.current = crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
    }

    const channel = supabase.channel(`watch-together:${normalized}`, {
      config: { broadcast: { self: false }, presence: { key: presenceKeyRef.current } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState() as RealtimePresenceState<{ name?: string }>;
        const names = Object.values(state)
          .flat()
          .map((entry) => entry.name || "Guest")
          .filter((name, i, arr) => arr.indexOf(name) === i);
        setMembers(names);
      })
      .on("broadcast", { event: "chat" }, ({ payload }) => {
        setMessages((prev) => [...prev, payload as ChatPayload].slice(-80));
      })
      .on("broadcast", { event: "sync" }, ({ payload }) => {
        if (roleRef.current !== "guest") return;
        const sync = payload as WatchSyncPayload;
        if (sync.mediaKey !== mediaKey) return;
        onSync(sync);
      })
      .on("broadcast", { event: "sync-request" }, ({ payload }) => {
        if (roleRef.current !== "host") return;
        const request = payload as { mediaKey?: string };
        if (request.mediaKey !== mediaKey || !isStarted()) return;
        void channel.send({
          type: "broadcast",
          event: "sync",
          payload: {
            mediaKey,
            position: getPosition(),
            duration: getDuration(),
            playing: getPlaying(),
            season,
            episode,
            server,
          } satisfies WatchSyncPayload,
        });
      })
      .subscribe(async (subscriptionStatus) => {
        if (subscriptionStatus === "SUBSCRIBED") {
          setStatus(nextRole === "host" ? "Room is live" : "Joined room");
          await channel.track({ name: displayName, userId: presenceKeyRef.current });
          if (nextRole === "guest") {
            await channel.send({
              type: "broadcast",
              event: "sync-request",
              payload: { mediaKey },
            });
          }
        } else if (subscriptionStatus === "CHANNEL_ERROR") {
          setStatus("Realtime connection failed.");
        }
      });

    channelRef.current = channel;
    setCode(normalized);
    setRole(nextRole);

    const url = new URL(window.location.href);
    url.searchParams.set("room", normalized);
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    roleRef.current = nextRole;
  };

  const createRoom = () => void connect(makeCode(), "host");

  const copyLink = async () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("room", code);
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  const sendChat = async () => {
    const text = draft.trim();
    if (!text || !channelRef.current) return;
    const payload: ChatPayload = {
      id: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`,
      name: displayName,
      text,
      sentAt: Date.now(),
    };
    setMessages((prev) => [...prev, payload].slice(-80));
    await channelRef.current.send({ type: "broadcast", event: "chat", payload });
    setDraft("");
  };

  const leaveRoom = async () => {
    if (channelRef.current) await channelRef.current.unsubscribe();
    channelRef.current = null;
    setRole(null);
    roleRef.current = null;
    const url = new URL(window.location.href);
    url.searchParams.delete("room");
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    setMembers([]);
    setMessages([]);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-end p-3 md:p-6 bg-black/65 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="w-full max-w-md h-[min(720px,calc(100vh-24px))] rounded-2xl border border-white/12 bg-[#0d0d10] shadow-[0_30px_100px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#8f8f98] font-bold">Watch Together</p>
            <h2 className="text-white font-bold mt-0.5 line-clamp-1">{title}</h2>
          </div>
          <button onClick={onClose} className="btn round" aria-label="Close Watch Together"><X size={16} /></button>
        </div>

        {!role ? (
          <div className="p-5 space-y-5">
            <label className="block">
              <span className="text-xs text-[#a9a9b2] font-semibold">Your room name</span>
              <input
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  try { localStorage.setItem("orvix:watch-name", e.target.value.slice(0, 24)); } catch {}
                }}
                maxLength={24}
                className="mt-2 w-full h-11 rounded-xl bg-white/[0.06] border border-white/10 px-3 text-sm text-white outline-none focus:border-white/30"
                placeholder="Guest"
              />
            </label>

            <button onClick={createRoom} className="w-full h-12 rounded-xl bg-white text-black font-bold text-sm hover:bg-[#eaeaea] transition-colors">
              Create room & get link
            </button>

            {status && <p className="text-xs text-[#8f8f98]">{status}</p>}
          </div>
        ) : (
          <>
            <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between gap-3">
              <button onClick={copyLink} className="flex-1 flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 hover:bg-white/[0.08] transition-colors">
                <span className="text-[10px] text-[#8f8f98] uppercase tracking-wider">Share link</span>
                <Copy size={13} className="text-[#8f8f98]" />
              </button>
              <div className="flex items-center gap-2 text-xs text-[#b9b9c4]"><Users size={14} /> {members.length || 1}</div>
              <button onClick={leaveRoom} className="text-xs text-[#ff9ba7] hover:text-[#ffc0c8]">Leave</button>
            </div>

            {copied && <div className="px-5 pt-2 text-xs text-[#8fe0ad]">Link copied! Share it to invite friends</div>}
            {status && <div className="px-5 pt-2 text-xs text-[#777782]">{status}</div>}

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {messages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-center text-xs text-[#777782] px-8">
                  Chat is ready. Share the room link to watch together.
                </div>
              ) : messages.map((message) => (
                <div key={message.id} className="rounded-xl bg-white/[0.04] border border-white/[0.06] px-3 py-2.5">
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <span className="text-[11px] font-bold text-[#d7d7de]">{message.name}</span>
                    <span className="text-[10px] text-[#777782]">{new Date(message.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  </div>
                  <p className="text-sm text-white/90 break-words">{message.text}</p>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => { e.preventDefault(); void sendChat(); }}
              className="p-4 border-t border-white/10 flex gap-2"
            >
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={500}
                className="h-11 flex-1 rounded-xl bg-white/[0.06] border border-white/10 px-3 text-sm text-white outline-none focus:border-white/30"
                placeholder="Send a message..."
              />
              <button type="submit" className="w-11 h-11 rounded-xl bg-white text-black flex items-center justify-center" aria-label="Send message"><Send size={16} /></button>
            </form>
          </>
        )}
      </aside>
    </div>
  );
}
