export type StreamTarget = {
  type: "movie" | "tv";
  id: number;
  season?: number;
  episode?: number;
  trailerKey?: string | null;
  lang?: string;
};

export type StreamServer = {
  id: string;
  name: string;
  label: string;
  quality: string;
  audio?: string;
  subs: string;
  adFree: boolean;
  kind: "embed" | "trailer";
  sandbox?: boolean;
  hindi?: boolean;
  build: (t: StreamTarget) => string | null;
};

const ACCENT = "5EA9FF";

export const SUBTITLE_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hin", label: "Hindi" },
  { code: "spa", label: "Spanish" },
  { code: "fre", label: "French" },
  { code: "ger", label: "German" },
  { code: "por", label: "Portuguese" },
  { code: "ara", label: "Arabic" },
  { code: "jpn", label: "Japanese" },
  { code: "kor", label: "Korean" },
  { code: "chi", label: "Chinese" },
  { code: "rus", label: "Russian" },
  { code: "ita", label: "Italian" },
  { code: "tur", label: "Turkish" },
  { code: "ind", label: "Indonesian" },
  { code: "dut", label: "Dutch" },
  { code: "pol", label: "Polish" },
] as const;

const pathFor = (t: StreamTarget) =>
  t.type === "movie" ? `movie/${t.id}` : `tv/${t.id}/${t.season || 1}/${t.episode || 1}`;

// BingeAPI is a documented, ad-free iframe embed with 13 selectable server slots,
// 4K/HD multi-quality streams, built-in subtitles + OpenSubtitles in 42 languages,
// multi-audio (English + Indian) on select slots, and a postMessage fullscreen command.
const binge = (
  slot: number,
  id: string,
  name: string,
  quality: string,
  opts: { audio?: string; subs?: string; label?: string; hindi?: boolean; extra?: Record<string, string> } = {}
): StreamServer => ({
  id,
  name,
  label: opts.label || `Server`,
  quality,
  audio: opts.audio,
  subs: opts.subs || "Built-in + 42 CC",
  adFree: true,
  hindi: opts.hindi,
  kind: "embed",
  build: (t) => {
    const params = new URLSearchParams({
      servers: String(slot),
      color: ACCENT,
      autoplay: "1",
      sub_lang: t.lang || "en",
      sub_os: "1",
      pause_overlay: "0",
      right_click: "0",
      autonext: "0",
      ...opts.extra,
    });
    return `https://bingeapi.st/embed/${pathFor(t)}?${params.toString()}`;
  },
});

const embedHeaven: StreamServer = {
  id: "embedheaven",
  name: "Orvix Ultra",
  label: "Server",
  quality: "4K/HD · 50+ CC",
  subs: "50+ subtitle languages",
  adFree: true,
  kind: "embed",
  build: (t) => {
    const params = new URLSearchParams({
      color: ACCENT,
      autoplay: "1",
      autoSubs: "1",
      subLang: t.lang || "en",
      idleArt: "poster",
      overlay: "0",
      episodeSelector: "1",
      nextEpisode: "1",
      skipIntro: "1",
      pip: "1",
      cast: "1",
      showServersTab: "0",
      servers: "s38",
      serverAliases: "Elara,Velora,Aurelia,Novara,Liora,Axion,Astoria,Elyra",
    });
    return `https://player.embedheaven.st/${pathFor(t)}?${params.toString()}`;
  },
};

const vidlink: StreamServer = {
  id: "vidlink",
  name: "Orvix Relay",
  label: "Server",
  quality: "HD · Backup",
  subs: "Player controls",
  adFree: false,
  kind: "embed",
  sandbox: true,
  build: (t) => `https://vidlink.pro/${pathFor(t)}?autoplay=1&color=${ACCENT}`,
};

const vidsrcpm: StreamServer = {
  id: "vidsrcpm",
  name: "Orvix Swift",
  label: "Server",
  quality: "HD · Backup",
  subs: "Player controls",
  adFree: false,
  kind: "embed",
  sandbox: true,
  build: (t) => `https://vidsrc.pm/embed/${pathFor(t)}`,
};

export const DEFAULT_SERVERS: StreamServer[] = [
  binge(86, "vega", "Orvix Vega", "HD · Latest", { subs: "Built-in + 42 CC" }),
  binge(80, "sirius", "Orvix Sirius", "4K", { subs: "Built-in + 42 CC" }),
  binge(84, "wezen", "Orvix Wezen", "4K", { subs: "Built-in + 42 CC" }),
  binge(93, "mira", "Orvix Mira", "HD", { subs: "Built-in + 42 CC" }),
  binge(87, "yildun", "Orvix Yildun", "4K", { subs: "Built-in + 42 CC" }),
  // Hindi dubbed server: available only for titles with a Hindi audio track.
  // Carries both Hindi and English audio so viewers can switch inside the player.
  binge(95, "nation", "Orvix Nation", "4K · Hindi + English", {
    label: "Hindi",
    audio: "Hindi + English",
    subs: "Hindi + 42 CC",
    hindi: true,
  }),
  binge(96, "canopus", "Orvix Canopus", "HD · Multi-audio", { audio: "EN + Hindi", subs: "Built-in + 42 CC", hindi: true }),
  binge(95, "regulus", "Orvix Regulus", "4K · Multi-audio", { audio: "EN + Hindi", subs: "Built-in + 42 CC", hindi: true }),
  binge(81, "aldebaran", "Orvix Aldebaran", "HD · Fast", { audio: "EN + Hindi", subs: "42 CC (OpenSubtitles)", hindi: true }),
  binge(92, "botein", "Orvix Botein", "HD", { subs: "Built-in + 42 CC" }),
  binge(94, "tarazed", "Orvix Tarazed", "4K", { subs: "42 CC (OpenSubtitles)" }),
  embedHeaven,
  vidlink,
  vidsrcpm,
  {
    id: "trailer",
    name: "Orvix Trailer",
    label: "Trailer",
    quality: "YouTube",
    subs: "YouTube CC",
    adFree: false,
    kind: "trailer",
    build: (t) => (t.trailerKey ? `https://www.youtube-nocookie.com/embed/${t.trailerKey}?rel=0` : null),
  },
];

type CustomConfig = { name?: string; movie?: string; tv?: string; quality?: string };

function customServers(): StreamServer[] {
  const raw = process.env.NEXT_PUBLIC_STREAM_SERVERS;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as CustomConfig[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((s) => s.movie || s.tv)
      .map((s, i) => ({
        id: `custom-${i}`,
        name: s.name || `Custom Server ${i + 1}`,
        label: "Server",
        quality: s.quality || "HD",
        subs: "Player controls",
        adFree: false,
        kind: "embed" as const,
        build: (t: StreamTarget) => {
          const tpl = t.type === "movie" ? s.movie : s.tv;
          if (!tpl) return null;
          return tpl
            .replace(/\{id\}/g, String(t.id))
            .replace(/\{season\}/g, String(t.season || 1))
            .replace(/\{episode\}/g, String(t.episode || 1))
            .replace(/\{lang\}/g, t.lang || "en");
        },
      }));
  } catch {
    return [];
  }
}

export function getServers(): StreamServer[] {
  const embeds = [...customServers(), ...DEFAULT_SERVERS.filter((s) => s.kind === "embed")];
  const trailer = DEFAULT_SERVERS.find((s) => s.kind === "trailer")!;
  return [...embeds, trailer];
}
