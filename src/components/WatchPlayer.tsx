"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Server,
  Play,
  Loader2,
  RefreshCw,
  Maximize2,
  ShieldCheck,
  ChevronDown,
  RotateCcw,
  AlertTriangle,
  Users,
} from "lucide-react";
import type { MediaDetail, SeasonDetail } from "@/types/tmdb";
import { getServers } from "@/lib/streams/servers";
import { getTitle, getYear, IMG } from "@/lib/tmdb/config";
import { cn } from "@/lib/utils";
import {
  clearProgressEverywhere,
  formatClock,
  getLocalProgressFor,
  persistProgress,
} from "@/lib/progress/local";
import { WatchTogether, type WatchSyncPayload } from "@/components/WatchTogether";

export function WatchPlayer({
  detail,
  type,
  initialSeason,
  initialSeasonNumber,
  initialEpisodeNumber,
  initialLang,
  initialServer,
  hindiAvailable = null,
  hindiServerId = null,
  initialResume = 0,
  autoResume = false,
}: {
  detail: MediaDetail;
  type: "movie" | "tv";
  initialSeason: SeasonDetail | null;
  initialSeasonNumber?: number;
  initialEpisodeNumber?: number;
  initialLang?: string;
  initialServer?: string;
  /** true = verified Hindi track, false = none found, null = unknown. */
  hindiAvailable?: boolean | null;
  hindiServerId?: string | null;
  initialResume?: number;
  autoResume?: boolean;
}) {
  const servers = getServers();
  const trailerKey =
    detail.videos?.results?.find((v) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser"))?.key ||
    detail.videos?.results?.find((v) => v.site === "YouTube")?.key;

  // English servers stay first & default for English originals. The Hindi dub
  // servers are only offered when the title has a Hindi track (verified
  // server-side); South/Hindi titles auto-select the Hindi server.
  const showHindi = hindiAvailable === true && Boolean(detail.hindiDub);
  const availableServers = servers.filter(
    (s) =>
      (!s.hindi || (detail.hindiDub && showHindi)) &&
      s.build({ type, id: detail.id, season: 1, episode: 1, trailerKey, lang: "en" })
  );

  const [serverIdx, setServerIdx] = useState(() => {
    if (initialServer) {
      const i = availableServers.findIndex((s) => s.id === initialServer);
      if (i >= 0) return i;
    }
    if (detail.hindiDub && !detail.dubbed) {
      const target = hindiServerId || "nation";
      const i = availableServers.findIndex((s) => s.id === target);
      if (i >= 0) return i;
    }
    return 0;
  });
  const [seasonNum, setSeasonNum] = useState(initialSeasonNumber || initialSeason?.season_number || 1);
  const [season, setSeason] = useState<SeasonDetail | null>(initialSeason);
  const [episodeNum, setEpisodeNum] = useState(initialEpisodeNumber || initialSeason?.episodes?.[0]?.episode_number || 1);
  const [reloadKey, setReloadKey] = useState(0);
  const [showEpisodes, setShowEpisodes] = useState(false);
  const [started, setStarted] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [resumeAt, setResumeAt] = useState(Math.max(0, Math.floor(initialResume)));
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [limitHit, setLimitHit] = useState<string | null>(null);
  const [togetherOpen, setTogetherOpen] = useState(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const seekTarget = useRef<number>(Math.max(0, Math.floor(initialResume)));
  const seekSent = useRef(false);
  const seekConfirmed = useRef(false);
  const seekStartedAt = useRef(0);
  const seekTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const positionRef = useRef(0);
  const durationRef = useRef(0);
  const lastSave = useRef(0);
  const lastSavedPos = useRef(0);
  const autoStarted = useRef(false);
  const playingRef = useRef(false);

  const active = availableServers[serverIdx] || availableServers[0];
  const src =
    active?.build({
      type,
      id: detail.id,
      season: seasonNum,
      episode: episodeNum,
      trailerKey,
      lang: active.hindi ? "hin" : "en",
    }) || "";
  const loadKey = `${src}-${reloadKey}`;
  const title = getTitle(detail);
  const backdrop = IMG.backdrop(detail.backdrop_path, "w1280") || IMG.poster(detail.poster_path, "w780");
  const poster = IMG.poster(detail.poster_path, "w500");
  const mediaKey = `${type}:${detail.id}`;

  const goFullscreen = () => {
    try {
      const el = wrapRef.current;
      if (el && !document.fullscreenElement) void el.requestFullscreen?.().catch(() => {});
    } catch {
      /* browser policy */
    }
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { source: "bingeapi_player_command", command: "fullscreen" },
        "*"
      );
    } catch {
      /* ignore */
    }
  };

  const stopSeekRetry = () => {
    if (seekTimer.current) {
      clearInterval(seekTimer.current);
      seekTimer.current = null;
    }
  };

  // Embeds initialize asynchronously; retry the exact-timestamp seek until the
  // player reports it reached the saved position (or a short timeout expires).
  const postPlayerCommand = (command: "play" | "pause") => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { source: "bingeapi_player_command", command },
        "*"
      );
      iframeRef.current?.contentWindow?.postMessage(
        { type: command === "play" ? "embedheaven:play" : "embedheaven:pause" },
        "*"
      );
    } catch {
      /* cross-origin */
    }
  };

  const sendSeek = () => {
    const target = seekTarget.current;
    if (target <= 0 || seekConfirmed.current || !iframeRef.current?.contentWindow) return;
    if (!seekStartedAt.current) seekStartedAt.current = Date.now();
    try {
      iframeRef.current.contentWindow.postMessage(
        { source: "bingeapi_player_command", command: "seek", value: target },
        "*"
      );
      iframeRef.current.contentWindow.postMessage(
        { type: "embedheaven:seek", timestamp: target },
        "*"
      );
    } catch {
      /* cross-origin */
    }
    if (!seekTimer.current) {
      seekTimer.current = setInterval(() => {
        if (seekConfirmed.current || Date.now() - seekStartedAt.current > 20000) {
          stopSeekRetry();
          return;
        }
        if (positionRef.current >= target - 3) {
          seekConfirmed.current = true;
          seekSent.current = true;
          stopSeekRetry();
          return;
        }
        sendSeek();
      }, 700);
    }
  };

  useEffect(() => () => stopSeekRetry(), []);

  const commit = (position: number, duration: number, force = false) => {
    if (duration <= 0 || position < 0 || active?.id === "trailer") return;
    durationRef.current = duration;
    positionRef.current = position;
    // Don't overwrite a saved timestamp with the embed's initial 0 / pre-seek frame.
    if (seekTarget.current > 0 && !seekConfirmed.current && position < seekTarget.current - 3) return;
    if (seekTarget.current > 0 && !seekConfirmed.current && position >= seekTarget.current - 3) {
      seekConfirmed.current = true;
      seekSent.current = true;
      stopSeekRetry();
    }
    const percent = (position / duration) * 100;
    if (percent >= 98) {
      clearProgressEverywhere(type, detail.id, type === "tv" ? seasonNum : undefined, type === "tv" ? episodeNum : undefined);
      setResumeAt(0);
      seekTarget.current = 0;
      return;
    }
    if (percent < 1) return;
    const now = Date.now();
    if (!force && (now - lastSave.current < 2000 || Math.abs(position - lastSavedPos.current) < 2)) return;
    lastSave.current = now;
    lastSavedPos.current = position;
    void persistProgress({
      media_type: type,
      media_id: detail.id,
      title,
      poster_path: detail.poster_path,
      backdrop_path: detail.backdrop_path,
      vote_average: detail.vote_average,
      year: getYear(detail),
      season: type === "tv" ? seasonNum : undefined,
      episode: type === "tv" ? episodeNum : undefined,
      position: Math.floor(position),
      duration: Math.floor(duration),
      percent: Math.min(100, Math.round(percent)),
      server: active?.id,
    });
  };

  const restorePosition = () => {
    const saved = getLocalProgressFor(type, detail.id, seasonNum, episodeNum);
    const matchesEpisode = type !== "tv" || (saved?.season === seasonNum && saved?.episode === episodeNum);
    if (initialResume > 0) {
      setResumeAt(Math.floor(initialResume));
      seekTarget.current = Math.floor(initialResume);
    } else if (saved && matchesEpisode && saved.position > 0) {
      setResumeAt(saved.position);
      seekTarget.current = saved.position;
    }
  };

  useEffect(() => {
    restorePosition();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isStarting) return;
    const t = setTimeout(() => setIsStarting(false), 3500);
    return () => clearTimeout(t);
  }, [isStarting, loadKey]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const d = e.data;
      if (!d || typeof d !== "object") return;
      // BingeAPI embed reports `{ source: "bingeapi_player", event: "time", info: seconds }`
      // plus `duration`, `seek`, `pause`, `ended` events.
      if (d.source === "bingeapi_player" || d.source === "bingeapi_player_command") {
        const ev = String(d.event || "");
        const info = typeof d.info === "number" ? d.info : null;
        if (ev === "duration" && info !== null && info > 0) {
          durationRef.current = info;
          return;
        }
        if (ev === "time" && info !== null) {
          positionRef.current = info;
          if (durationRef.current > 0) commit(info, durationRef.current);
          return;
        }
        if (ev === "seek" && info !== null) {
          positionRef.current = info;
          if (seekTarget.current > 0 && info >= seekTarget.current - 3) {
            seekConfirmed.current = true;
            seekSent.current = true;
            stopSeekRetry();
          }
          if (durationRef.current > 0) commit(info, durationRef.current, true);
          return;
        }
        if (ev === "play") {
          playingRef.current = true;
          return;
        }
        if (ev === "pause") {
          playingRef.current = false;
          if (durationRef.current > 0 && positionRef.current > 0) commit(positionRef.current, durationRef.current, true);
          return;
        }
        if (ev === "error") {
          const msg = typeof d.info === "string" ? d.info : "";
          // The embed rate-limits per connection (IP). Surface a friendly
          // fallback instead of leaving the viewer stuck.
          if (/limit/i.test(msg) || /rate/i.test(msg)) setLimitHit(msg || "Play limit reached");
          return;
        }
        if (ev === "ended") {
          playingRef.current = false;
          clearProgressEverywhere(type, detail.id, type === "tv" ? seasonNum : undefined, type === "tv" ? episodeNum : undefined);
          setResumeAt(0);
          seekTarget.current = 0;
          return;
        }
      }
      // Generic embed postMessage format fallback.
      const pos = typeof d.currentTime === "number" ? d.currentTime : typeof d.position === "number" ? d.position : null;
      const dur = typeof d.duration === "number" ? d.duration : null;
      if (typeof d.playing === "boolean") playingRef.current = d.playing;
      if (pos !== null && dur !== null && dur > 0) {
        positionRef.current = pos;
        commit(pos, dur);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, detail.id, seasonNum, episodeNum, active?.id]);

  // Capture the last reported second when leaving the tab so resume is exact.
  useEffect(() => {
    const flush = () => {
      if (started && durationRef.current > 0 && positionRef.current > 0) {
        commit(positionRef.current, durationRef.current, true);
      }
    };
    const onVisibility = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, type, detail.id, seasonNum, episodeNum, active?.id]);

  // Show the third-party embed disclaimer the first time a Hindi dub server is
  // used in a session.
  useEffect(() => {
    if (!active?.hindi) return;
    try {
      if (sessionStorage.getItem("orvix:dubNotice:v1") === "1") return;
    } catch {
      /* private mode */
    }
    setNoticeOpen(true);
  }, [active?.hindi]);

  const dismissNotice = () => {
    setNoticeOpen(false);
    try {
      sessionStorage.setItem("orvix:dubNotice:v1", "1");
    } catch {
      /* ignore */
    }
  };

  const startPlayback = (opts: { server?: number; season?: number; episode?: number; position?: number; fromStart?: boolean } = {}) => {
    setLimitHit(null);
    if (opts.fromStart) {
      setResumeAt(0);
      seekTarget.current = 0;
      positionRef.current = 0;
      seekSent.current = false;
      seekConfirmed.current = true;
      seekStartedAt.current = 0;
      stopSeekRetry();
      clearProgressEverywhere(type, detail.id);
    }
    if (opts.season !== undefined) setSeasonNum(opts.season);
    if (opts.episode !== undefined) setEpisodeNum(opts.episode);
    // Episode/season switch: resume the new episode from its own saved position
    // (or the very beginning), never from the previous episode's timestamp.
    if (opts.season !== undefined || opts.episode !== undefined) {
      const nextSeason = opts.season ?? seasonNum;
      const nextEpisode = opts.episode ?? episodeNum;
      const saved = getLocalProgressFor(type, detail.id, nextSeason, nextEpisode);
      seekTarget.current = opts.position !== undefined
        ? Math.max(0, Math.floor(opts.position))
        : saved && saved.position > 0
          ? Math.floor(saved.position)
          : 0;
      setResumeAt(seekTarget.current);
    } else if (opts.position !== undefined) {
      seekTarget.current = Math.max(0, Math.floor(opts.position));
      setResumeAt(seekTarget.current);
    } else if (opts.server !== undefined && positionRef.current > 0) {
      // Server switch: carry the current playback position over so the new
      // server resumes the exact scene instead of an older target.
      seekTarget.current = Math.floor(positionRef.current);
      setResumeAt(seekTarget.current);
    }
    if (opts.server !== undefined) setServerIdx(opts.server);
    seekSent.current = false;
    if (seekTarget.current > 0) {
      seekConfirmed.current = false;
      seekStartedAt.current = 0;
      stopSeekRetry();
    }
    setStarted(true);
    playingRef.current = true;
    setIsStarting(true);
    wrapRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  useEffect(() => {
    if (!autoResume || autoStarted.current) return;
    autoStarted.current = true;
    startPlayback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoResume]);

  const nextServer = () => {
    if (availableServers.length < 2) return;
    startPlayback({ server: (serverIdx + 1) % availableServers.length });
  };

  useEffect(() => {
    const room = new URLSearchParams(window.location.search).get("room")
      ?.replace(/[^A-Z0-9]/gi, "")
      .toUpperCase()
      .slice(0, 8);
    if (room) setTogetherOpen(true);
  }, []);

  const handleRoomSync = (sync: WatchSyncPayload) => {
    const serverIdxFromSync = sync.server
      ? availableServers.findIndex((server) => server.id === sync.server)
      : -1;

    if (type === "tv" && sync.season && sync.episode) {
      if (sync.season !== seasonNum) {
        if (serverIdxFromSync >= 0) setServerIdx(serverIdxFromSync);
        void loadSeason(sync.season, sync.episode, sync.position);
        playingRef.current = sync.playing;
        window.setTimeout(() => postPlayerCommand(sync.playing ? "play" : "pause"), 150);
        return;
      }
      if (sync.episode !== episodeNum) {
        startPlayback({
          episode: sync.episode,
          position: sync.position,
          server: serverIdxFromSync >= 0 ? serverIdxFromSync : undefined,
        });
        playingRef.current = sync.playing;
        postPlayerCommand(sync.playing ? "play" : "pause");
        return;
      }
    }

    if (serverIdxFromSync >= 0 && serverIdxFromSync !== serverIdx) {
      startPlayback({ server: serverIdxFromSync, position: sync.position });
    } else if (started) {
      if (Math.abs(positionRef.current - sync.position) > 2) {
        seekTarget.current = Math.max(0, Math.floor(sync.position));
        seekConfirmed.current = false;
        seekSent.current = false;
        seekStartedAt.current = 0;
        setResumeAt(seekTarget.current);
        stopSeekRetry();
        window.setTimeout(sendSeek, 50);
      }
    } else {
      startPlayback({ position: sync.position });
    }

    if (sync.playing !== playingRef.current) {
      playingRef.current = sync.playing;
      postPlayerCommand(sync.playing ? "play" : "pause");
    }
  };

  const loadSeason = async (num: number, episodeOverride?: number, positionOverride?: number) => {
    setSeasonNum(num);
    try {
      const res = await fetch(`/api/season?id=${detail.id}&season=${num}`);
      if (res.ok) {
        const data = (await res.json()) as SeasonDetail;
        setSeason(data);
        const firstEp = episodeOverride ?? data.episodes?.[0]?.episode_number ?? 1;
        startPlayback({ season: num, episode: firstEp, position: positionOverride });
      } else {
        startPlayback({ season: num, episode: episodeOverride ?? 1, position: positionOverride });
      }
    } catch {
      startPlayback({ season: num, episode: episodeOverride ?? 1, position: positionOverride });
    }
  };

  const seasons = (detail.seasons || []).filter((s) => s.season_number > 0);
  const episodes = season?.episodes || [];

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="container-shell space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href={`/${type}/${detail.id}`}
              className="btn round"
              aria-label="Back to details"
            >
              <ArrowLeft size={18} />
            </Link>
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">
                {title}
              </h1>
              <p className="text-xs text-[#8f8f98]">
                {getYear(detail) || "—"} · {type === "tv" ? `Season ${seasonNum} · Episode ${episodeNum}` : "Movie"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {availableServers.length > 1 && (
              <button onClick={nextServer} className="btn">
                <RefreshCw size={15} /> Switch Server
              </button>
            )}
            <button
              onClick={() => setTogetherOpen(true)}
              className="btn"
              aria-label="Watch Together"
            >
              <Users size={15} /> Watch Together
            </button>
            <button onClick={goFullscreen} className="btn round" aria-label="Fullscreen">
              <Maximize2 size={16} />
            </button>
          </div>
        </div>

        <div
          ref={wrapRef}
          className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[#0a0a0c] border border-white/10 shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
        >
          {!started ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
              {backdrop && (
                <Image
                  src={backdrop}
                  alt=""
                  fill
                  unoptimized
                  className="object-cover opacity-35"
                  sizes="100vw"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#060607] via-[#060607]/70 to-[#060607]/30" />
              <div className="relative z-10 flex flex-col items-center gap-5 max-w-md">
                {poster && (
                  <div className="relative w-28 sm:w-36 aspect-[2/3] rounded-xl overflow-hidden border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
                    <Image src={poster} alt={title} fill unoptimized className="object-cover" sizes="160px" />
                  </div>
                )}
                <button
                  onClick={() => startPlayback()}
                  className="btn primary h-14 px-8 text-base"
                >
                  <Play size={18} className="fill-current" />
                  {resumeAt > 0 ? `Resume from ${formatClock(resumeAt)}` : "Play Now"}
                </button>
                {resumeAt > 0 && (
                  <button
                    onClick={() => startPlayback({ fromStart: true })}
                    className="btn text-xs h-9 px-4"
                  >
                    <RotateCcw size={14} /> Start from beginning
                  </button>
                )}
                <p className="text-xs text-[#8f8f98] flex items-center gap-1.5">
                  <ShieldCheck size={14} /> Source: {active?.name || "Default"}
                </p>
              </div>
            </div>
          ) : (
            <>
              <iframe
                key={loadKey}
                ref={iframeRef}
                src={src}
                className="w-full h-full border-0"
                allowFullScreen
                allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                onLoad={() => {
                  setIsStarting(false);
                  sendSeek();
                }}
              />
              {isStarting && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#060607]/80 backdrop-blur-sm pointer-events-none">
                  <div className="flex items-center gap-3 text-sm font-medium text-white">
                    <Loader2 size={18} className="animate-spin" />
                    Loading stream...
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Rate-limit fallback: the embed throttles per connection (IP). */}
        {limitHit && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-[#ff8b6b]/35 bg-[#2a1410]/70 p-4">
            <div className="flex items-start gap-3 flex-1">
              <AlertTriangle size={18} className="text-[#ff9f7a] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-white">This server hit its play limit</p>
                <p className="text-xs text-[#e2b7a8] mt-0.5 leading-relaxed">
                  The third-party source rate-limits playback per connection (your IP). Switch to another
                  server below — Orvix Ultra, Relay and Swift use different sources — or wait a few minutes.
                  Watching over mobile data / another network also resets the limit.
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                const cur = availableServers[serverIdx]?.id;
                const i = availableServers.findIndex((s) => s.id !== cur && !s.hindi && s.kind === "embed");
                startPlayback({ server: i >= 0 ? i : (serverIdx + 1) % availableServers.length });
              }}
              className="shrink-0 h-9 px-4 rounded-xl bg-white text-black text-xs font-bold hover:bg-[#e8e8ee] transition-colors"
            >
              Try another server
            </button>
          </div>
        )}

        {/* Server selector */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-[#111113] border border-white/10">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8f8f98]">
            <Server size={14} /> Servers
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {availableServers.map((s, i) => (
              <button
                key={s.id}
                onClick={() => startPlayback({ server: i })}
                className={cn(
                  "px-4 py-2 rounded-full text-xs font-semibold transition-all",
                  s.hindi
                    ? "border border-[#f59e0b]/50"
                    : "",
                  i === serverIdx
                    ? s.hindi
                      ? "bg-[#f59e0b] text-black"
                      : "bg-white text-black"
                    : s.hindi
                      ? "bg-[#f59e0b]/10 text-[#fcd34d] hover:bg-[#f59e0b]/20"
                      : "bg-white/[0.06] text-[#d2d2d7] hover:bg-white/[0.12] hover:text-white"
                )}
              >
                {s.hindi && "HINDI DUB · "}
                {s.name}
              </button>
            ))}
          </div>
        </div>

        {/* Episodes selector for TV */}
        {type === "tv" && (seasons.length > 0 || episodes.length > 0) && (
          <div className="rounded-2xl bg-[#111113] border border-white/10 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar">
                {seasons.map((s) => (
                  <button
                    key={s.season_number}
                    onClick={() => loadSeason(s.season_number)}
                    className={cn(
                      "px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all",
                      s.season_number === seasonNum
                        ? "bg-white text-black"
                        : "bg-white/[0.05] text-[#d2d2d7] hover:bg-white/[0.1]"
                    )}
                  >
                    Season {s.season_number}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setShowEpisodes((v) => !v)}
                className="btn h-9 px-4 text-xs"
              >
                Episodes ({episodes.length})
                <ChevronDown size={14} className={cn("transition-transform", showEpisodes && "rotate-180")} />
              </button>
            </div>

            {episodes.length > 0 && (
              <div className={cn("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3", !showEpisodes && "max-h-[340px] overflow-y-auto pr-1")}>
                {episodes.map((ep) => {
                  const isCurrent = ep.episode_number === episodeNum;
                  const still = IMG.still(ep.still_path) || IMG.backdrop(ep.still_path, "w780") || poster;
                  return (
                    <button
                      key={ep.id}
                      onClick={() => startPlayback({ episode: ep.episode_number })}
                      className={cn(
                        "flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all",
                        isCurrent
                          ? "bg-white/10 border-white/40"
                          : "bg-white/[0.02] border-white/5 hover:bg-white/[0.06] hover:border-white/15"
                      )}
                    >
                      <div className="relative w-24 aspect-video rounded-lg overflow-hidden bg-[#1a1a1d] shrink-0">
                        {still ? (
                          <Image src={still} alt={ep.name || `Episode ${ep.episode_number}`} fill unoptimized className="object-cover" sizes="120px" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-[#8f8f98]">EP {ep.episode_number}</div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[#8f8f98]">EP {ep.episode_number}</p>
                        <p className="text-xs font-semibold text-white line-clamp-1">{ep.name || `Episode ${ep.episode_number}`}</p>
                        {ep.runtime ? <p className="text-[10px] text-[#8f8f98] mt-0.5">{ep.runtime} min</p> : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <WatchTogether
        open={togetherOpen}
        onClose={() => setTogetherOpen(false)}
        mediaKey={mediaKey}
        type={type}
        mediaId={detail.id}
        title={title}
        season={type === "tv" ? seasonNum : undefined}
        episode={type === "tv" ? episodeNum : undefined}
        server={active?.id}
        getPosition={() => positionRef.current}
        getDuration={() => durationRef.current}
        isStarted={() => started}
        getPlaying={() => playingRef.current}
        onSync={handleRoomSync}
      />

      {noticeOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/12 bg-[#0e0e12] p-6 shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">🎧</span>
              <h3 className="text-white font-bold text-base">Hindi dub &amp; third-party servers</h3>
            </div>
            <ul className="space-y-2.5 text-[13px] leading-relaxed text-[#b9b9c4]">
              <li>
                Orvix plays through <strong className="text-white">third-party embeds</strong>. They
                rate-limit playback <strong className="text-white">per connection (IP)</strong>, so a busy
                network can show a temporary &quot;play limit reached&quot;. If that happens, switch to another
                server (Orvix Ultra / Relay / Swift use different sources) or wait a few minutes. Ads come from
                the embed too, not from Orvix.
              </li>
              <li>
                Not every South Indian or English title has a Hindi dub. If a title has no Hindi track we
                don&apos;t show the Hindi server — <span className="text-[#fcd34d]">sorry for that!</span>
              </li>
              <li>
                On titles that do have a dub, pick the <strong className="text-white">Orvix Nation</strong>{" "}
                server. If it still starts in the original language, open the player&apos;s audio menu (🎧) and
                choose <strong className="text-white">Hindi</strong>.
              </li>
            </ul>
            <button
              onClick={dismissNotice}
              className="mt-5 w-full h-11 rounded-xl bg-white text-black font-bold text-sm hover:bg-[#e8e8ee] transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
