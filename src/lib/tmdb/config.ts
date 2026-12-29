export const TMDB_BASE = "https://api.themoviedb.org/3";
export const TMDB_IMAGE = "https://image.tmdb.org/t/p";

// Paths can be either TMDB relative paths or full HTTPS URLs (e.g. JustWatch CDN).
const resolve = (path: string | null, base: string) => {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${base}${path}`;
};

export const IMG = {
  poster: (path: string | null, size: "w342" | "w500" | "w780" = "w500") =>
    resolve(path, `${TMDB_IMAGE}/${size}`),
  backdrop: (path: string | null, size: "w780" | "w1280" | "original" = "w1280") =>
    resolve(path, `${TMDB_IMAGE}/${size}`),
  profile: (path: string | null, size: "w185" | "h632" = "w185") =>
    resolve(path, `${TMDB_IMAGE}/${size}`),
  still: (path: string | null) => resolve(path, `${TMDB_IMAGE}/w300`),
  logo: (path: string | null) => resolve(path, `${TMDB_IMAGE}/w92`),
};

export function getTitle(item: { title?: string; name?: string; original_title?: string; original_name?: string; original_language?: string }) {
  // For anime and Japanese content, prefer the localized English title
  const isJapanese = item.original_language === "ja";
  
  // Get the display title (should be English if language=en-US was used)
  const displayTitle = item.title || item.name;
  const originalTitle = item.original_title || item.original_name;
  
  // If we have a display title and it's different from original, use it (it's the English translation)
  if (displayTitle && originalTitle && displayTitle !== originalTitle) {
    return displayTitle;
  }
  
  // If display title exists, use it (even if same as original)
  if (displayTitle) {
    return displayTitle;
  }
  
  // Last resort: use original title
  return originalTitle || "Untitled";
}

export function getYear(item: { release_date?: string; first_air_date?: string }) {
  const d = item.release_date || item.first_air_date;
  return d ? d.slice(0, 4) : "";
}

export function ratingColor(v: number) {
  if (v >= 7) return "text-emerald-400";
  if (v >= 5) return "text-amber-400";
  return "text-rose-400";
}

export function formatRuntime(min?: number) {
  if (!min) return null;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}
