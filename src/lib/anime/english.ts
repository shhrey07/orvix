import "server-only";
import type { MediaItem, MediaListResponse } from "@/types/tmdb";

const ANILIST = "https://graphql.anilist.co";
const TITLE_TTL = 24 * 60 * 60 * 1000;
const LIST_TTL = 30 * 60 * 1000;

const ROMAJI_TO_ENGLISH: Record<string, string> = {
  "shingeki no kyojin": "Attack on Titan",
  "kusuriya no hitorigoto": "The Apothecary Diaries",
  "hotaru no yomeiri": "Firefly Wedding",
  "kimetsu no yaiba": "Demon Slayer: Kimetsu no Yaiba",
  "boku no hero academia": "My Hero Academia",
  "sousou no frieren": "Frieren: Beyond Journey's End",
  "ao no hako": "Blue Box",
  "hagane no renkinjutsushi": "Fullmetal Alchemist: Brotherhood",
  "kimi no na wa": "Your Name.",
  "kimi no na wa.": "Your Name.",
  "sen to chihiro no kamikakushi": "Spirited Away",
  "tenki no ko": "Weathering With You",
  "koe no katachi": "A Silent Voice",
  "kaguya-sama wa kokurasetai": "Kaguya-sama: Love Is War",
  "seishun buta yarou": "Rascal Does Not Dream of Bunny Girl Senpai",
  "yakusoku no neverland": "The Promised Neverland",
  "bocchi the rock!": "Bocchi the Rock!",
  "tensei shitara slime datta ken": "That Time I Got Reincarnated as a Slime",
  "ore dake level up na ken": "Solo Leveling",
  "kono subarashii sekai ni shukufuku wo!": "KonoSuba: God's Blessing on This Wonderful World!",
  "re:zero kara hajimeru isekai seikatsu": "Re:ZERO -Starting Life in Another World-",
  "haikyuu!!": "Haikyu!!",
  "shigatsu wa kimi no uso": "Your Lie in April",
  "mushoku tensei": "Mushoku Tensei: Jobless Reincarnation",
  "jigokuraku": "Hell's Paradise",
  "dandadan": "DAN DA DAN",
  "tokoyo ghoul": "Tokyo Ghoul",
  "koori no jouheki": "The Ramparts of Ice",
  "seitokai ni mo ana wa aru!": "Even the Student Council Has Its Holes!",
};

const ROMAJI_HINT =
  /[\u3040-\u30ff\u4e00-\u9faf]|\b(?:no|wa|wo|ni|kara|made|datta|shitara|shingeki|kyojin|kusuriya|hitorigoto|kimetsu|yaiba|boku|sousou|hotaru|yomeiri|monogatari|tensei|isekai|sekai|shoujo|shounen|mahou|maou|seishun|yuusha|densetsu|senki|koukou|kanojo|ore\s+dake|kono\s+|hajimeru|kouryaku|jouheki|seitokai)\b/i;

const titleCache = new Map<string, { expires: number; value: string }>();
const listCache = new Map<string, { expires: number; value: MediaListResponse }>();

function cleanEnglishDisplay(raw: string): string {
  return raw
    .replace(/\u2019/g, "'")
    .replace(/\u2018/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function searchKeyFromTitle(title: string): string {
  return cleanEnglishDisplay(title)
    .replace(/\s*-\s*[^-]*\bthe movie\b\s*:?/i, " ")
    .replace(/\s+(?:season|cour|part)\s+\d+(?:\s+part\s+\d+)?/gi, "")
    .replace(/\s+\d+(?:st|nd|rd|th)\s+season/gi, "")
    .replace(/\s+second\s+season/gi, "")
    .replace(/\s+final\s+season/gi, "")
    .replace(/\s*-\s*starting life in another world\s*-/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function looksNonEnglishOrRomaji(title: string): boolean {
  return ROMAJI_HINT.test(title);
}

async function anilistQuery<T>(query: string, variables: Record<string, unknown>, timeout = 5000): Promise<T | null> {
  try {
    const res = await fetch(ANILIST, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeout),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: T };
    return json.data || null;
  } catch {
    return null;
  }
}

export async function resolveEnglishAnimeTitle(rawTitle: string): Promise<string> {
  const clean = rawTitle.trim();
  if (!clean) return rawTitle;
  const key = clean.toLowerCase();

  const dict = ROMAJI_TO_ENGLISH[key];
  if (dict) return dict;

  const hit = titleCache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;

  let resolved = clean;

  // 1. Try AniList official English title
  const ani = await anilistQuery<{ Media?: { title?: { english?: string | null; romaji?: string | null } } }>(
    `query ($search: String) { Media(search: $search, type: ANIME) { title { english romaji } } }`,
    { search: clean },
    3500
  );
  if (ani?.Media?.title?.english) {
    resolved = cleanEnglishDisplay(ani.Media.title.english);
  } else {
    // 2. Fallback to TVmaze English show name
    try {
      const r = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(clean)}`, {
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(3000),
      });
      if (r.ok) {
        const list = (await r.json()) as { show?: { name?: string } }[];
        const eng = list[0]?.show?.name;
        if (eng && eng.trim() && !/[\u3040-\u30ff\u4e00-\u9faf]/.test(eng)) {
          resolved = cleanEnglishDisplay(eng);
        }
      }
    } catch {
      /* keep original */
    }
  }

  titleCache.set(key, { expires: Date.now() + TITLE_TTL, value: resolved });
  return resolved;
}

export async function enrichEnglishTitles(items: MediaItem[]): Promise<MediaItem[]> {
  return Promise.all(
    items.map(async (item) => {
      const raw = item.title || item.name || "";
      if (!raw || !looksNonEnglishOrRomaji(raw)) return item;
      const eng = await resolveEnglishAnimeTitle(raw);
      if (!eng || eng === raw) return item;
      if (item.media_type === "tv" || item.name !== undefined) {
        return { ...item, name: eng, original_name: item.original_name || raw };
      }
      return { ...item, title: eng, original_title: item.original_title || raw };
    })
  );
}

interface AniListNode {
  id: number;
  title?: { english?: string | null; romaji?: string | null };
  description?: string | null;
  averageScore?: number | null;
  popularity?: number | null;
  startDate?: { year?: number | null; month?: number | null; day?: number | null } | null;
  format?: string | null;
  bannerImage?: string | null;
  coverImage?: { extraLarge?: string | null; large?: string | null } | null;
}

function stripHtml(s?: string | null): string {
  if (!s) return "";
  return s.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

export async function fetchAniListAnime(
  type: "movie" | "tv",
  page: number,
  sort: "popular" | "trending" | "top_rated" | "newest",
  resolveToCatalog: (query: string, type: "movie" | "tv") => Promise<MediaItem | null>
): Promise<MediaListResponse | null> {
  const cacheKey = `${type}:${page}:${sort}`;
  const cached = listCache.get(cacheKey);
  if (cached && cached.expires > Date.now()) return cached.value;

  const aniSort =
    sort === "top_rated"
      ? ["SCORE_DESC"]
      : sort === "newest"
        ? ["START_DATE_DESC", "POPULARITY_DESC"]
        : sort === "trending"
          ? ["TRENDING_DESC"]
          : type === "tv"
            ? ["TRENDING_DESC", "POPULARITY_DESC"]
            : ["POPULARITY_DESC"];

  const formats = type === "movie" ? ["MOVIE"] : ["TV", "ONA"];

  const data = await anilistQuery<{
    Page?: { pageInfo?: { hasNextPage?: boolean; lastPage?: number }; media?: AniListNode[] };
  }>(
    `query ($page: Int, $perPage: Int, $sort: [MediaSort], $formats: [MediaFormat]) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { hasNextPage lastPage }
        media(type: ANIME, format_in: $formats, sort: $sort, isAdult: false, averageScore_greater: 50) {
          id
          title { english romaji }
          description(asHtml: false)
          averageScore
          popularity
          startDate { year month day }
          format
          bannerImage
          coverImage { extraLarge large }
        }
      }
    }`,
    { page, perPage: 22, sort: aniSort, formats },
    6000
  );

  const nodes = data?.Page?.media || [];
  if (!nodes.length) return null;

  const resolved = await Promise.all(
    nodes.map(async (n): Promise<MediaItem | null> => {
      const englishRaw = n.title?.english || n.title?.romaji || "";
      if (!englishRaw) return null;
      const displayTitle = cleanEnglishDisplay(englishRaw);
      const searchName = searchKeyFromTitle(displayTitle);
      const romaji = n.title?.romaji || displayTitle;

      const match =
        (await resolveToCatalog(searchName, type)) ||
        (romaji !== searchName ? await resolveToCatalog(searchKeyFromTitle(romaji), type) : null);

      const year = n.startDate?.year;
      const date = year
        ? `${year}-${String(n.startDate?.month || 1).padStart(2, "0")}-${String(n.startDate?.day || 1).padStart(2, "0")}`
        : undefined;
      const score = n.averageScore ? Math.round((n.averageScore / 10) * 10) / 10 : match?.vote_average || 0;
      const poster = n.coverImage?.extraLarge || n.coverImage?.large || match?.poster_path || null;
      const backdrop = n.bannerImage || match?.backdrop_path || poster;

      if (!match || !match.id) return null;

      return {
        ...match,
        id: match.id,
        media_type: type,
        ...(type === "tv"
          ? { name: displayTitle, original_name: romaji, first_air_date: match.first_air_date || date }
          : { title: displayTitle, original_title: romaji, release_date: match.release_date || date }),
        overview: stripHtml(n.description) || match.overview || "",
        poster_path: poster,
        backdrop_path: backdrop,
        vote_average: score || match.vote_average,
        popularity: n.popularity || match.popularity,
        original_language: "en",
      };
    })
  );

  const seen = new Set<number>();
  const results = resolved.filter((item): item is MediaItem => {
    if (!item || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  if (!results.length) return null;

  const response: MediaListResponse = {
    page,
    results,
    total_pages: data?.Page?.pageInfo?.lastPage || page,
    total_results: results.length * (data?.Page?.pageInfo?.lastPage || 1),
    hasNext: Boolean(data?.Page?.pageInfo?.hasNextPage),
  };

  listCache.set(cacheKey, { expires: Date.now() + LIST_TTL, value: response });
  return response;
}
