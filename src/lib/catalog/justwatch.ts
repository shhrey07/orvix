import "server-only";
import { omdbInfo } from "./omdb";
import { SOUTH_HINDI_JW_IDS } from "./southHindi";
import { HINDI_DUB_ENGLISH_JW_IDS } from "./hindiDub";
import { looksNonEnglishOrRomaji, resolveEnglishAnimeTitle } from "@/lib/anime/english";
import type { Genre, MediaDetail, MediaItem, MediaListResponse, ProviderOption, RegionProviders, WatchProvidersResponse } from "@/types/tmdb";

const GRAPHQL = "https://apis.justwatch.com/graphql";
const IMAGES = "https://images.justwatch.com";
const CACHE_TTL = 30 * 60 * 1000;
const CACHE_LIMIT = 600;

export type CatalogType = "all" | "movie" | "tv";
export type CatalogSort = "popular" | "trending" | "top_rated" | "newest";

export type CatalogQuery = {
  type?: CatalogType;
  genreId?: number | string;
  query?: string;
  packages?: (number | string)[];
  region?: string;
  sort?: CatalogSort;
  page?: number;
  perPage?: number;
  minYear?: number;
  maxYear?: number;
};

type GenreDef = { id: number; name: string; jw: string; aliases?: number[] };

// JustWatch genre codes mapped to stable TMDB-style IDs so genre filters and
// genre chips stay consistent in both keyless (JustWatch) and TMDB modes.
export const JW_GENRES: GenreDef[] = [
  { id: 28, name: "Action & Adventure", jw: "act", aliases: [10759] },
  { id: 35, name: "Comedy", jw: "cmy" },
  { id: 80, name: "Crime", jw: "crm" },
  { id: 18, name: "Drama", jw: "drm" },
  { id: 14, name: "Fantasy", jw: "fnt", aliases: [10765] },
  { id: 27, name: "Horror", jw: "hrr" },
  { id: 10749, name: "Romance", jw: "rma" },
  { id: 878, name: "Science Fiction", jw: "scf" },
  { id: 53, name: "Mystery & Thriller", jw: "trl", aliases: [9648] },
  { id: 16, name: "Animation", jw: "ani" },
  { id: 99, name: "Documentary", jw: "doc" },
  { id: 10751, name: "Kids & Family", jw: "fml", aliases: [10762] },
  { id: 36, name: "History", jw: "hst" },
  { id: 10402, name: "Music & Musical", jw: "msc" },
  { id: 10001, name: "Sport", jw: "spt" },
  { id: 10752, name: "War & Military", jw: "war", aliases: [10768] },
  { id: 37, name: "Western", jw: "wsn" },
  { id: 10764, name: "Reality", jw: "rly" },
  { id: 10010, name: "Made in Europe", jw: "eur" },
];

export const CATALOG_GENRES: Genre[] = JW_GENRES.map(({ id, name }) => ({ id, name }));

const idToJw = new Map<number, string>();
const jwToIds = new Map<string, number[]>();
for (const g of JW_GENRES) {
  for (const id of [g.id, ...(g.aliases || [])]) idToJw.set(id, g.jw);
  jwToIds.set(g.jw, [g.id, ...(g.aliases || [])]);
}

type JWScoring = { imdbScore?: number; imdbVotes?: number; tmdbScore?: number; tmdbPopularity?: number };
type JWContent = {
  title?: string;
  originalTitle?: string;
  originalReleaseYear?: number;
  originalReleaseDate?: string;
  posterUrl?: string | null;
  backdrops?: { backdropUrl?: string | null }[];
  shortDescription?: string;
  genres?: { shortName: string; translation?: string }[];
  scoring?: JWScoring;
  runtime?: number | null;
  ageCertification?: string | null;
  fullPath?: string;
  externalIds?: { imdbId?: string | null; tmdbId?: string | null };
  credits?: { name?: string; role?: string; characterName?: string }[];
};
type JWOffer = { monetizationType?: string; type?: string; package?: { packageId?: number; clearName?: string; icon?: string | null } };
type JWNode = {
  id: string;
  objectType?: string;
  content?: JWContent | null;
  offers?: JWOffer[];
};
type JWSort = "POPULAR" | "TRENDING" | "IMDB_SCORE" | "RELEASE_YEAR";

type CursorPage = { popularTitles: { pageInfo: { hasNextPage: boolean; endCursor: string } } };
type PopularPage = { popularTitles: { pageInfo: { hasNextPage: boolean; endCursor: string }; edges: { node: JWNode }[] } };

const CARD_FIELDS = `
  id objectType
  content(country:$country,language:$language){
    title originalTitle originalReleaseYear originalReleaseDate posterUrl
    backdrops{backdropUrl} shortDescription
    genres{shortName translation(language:$language)}
    scoring{imdbScore imdbVotes tmdbScore tmdbPopularity}
    externalIds{imdbId tmdbId}
  }
`;

const POPULAR_QUERY = `
  query OrvixCatalog($first:Int!,$country:Country!,$language:Language!,$filter:TitleFilter!,$sortBy:PopularTitlesSorting!,$after:String){
    popularTitles(first:$first,after:$after,country:$country,language:$language,filter:$filter,sortBy:$sortBy){
      pageInfo{hasNextPage endCursor}
      edges{node{${CARD_FIELDS}}}
    }
  }
`;

const CURSOR_QUERY = `
  query OrvixCursor($first:Int!,$country:Country!,$language:Language!,$filter:TitleFilter!,$sortBy:PopularTitlesSorting!,$after:String){
    popularTitles(first:$first,after:$after,country:$country,language:$language,filter:$filter,sortBy:$sortBy){
      pageInfo{hasNextPage endCursor}
      edges{node{id}}
    }
  }
`;

const NODE_QUERY = `
  query OrvixNode($id:ID!,$country:Country!,$language:Language!){
    node(id:$id){
      id ... on MovieOrShow {
        objectType
        content(country:$country,language:$language){
          title originalTitle originalReleaseYear originalReleaseDate posterUrl
          backdrops{backdropUrl} shortDescription runtime ageCertification fullPath
          genres{shortName translation(language:$language)}
          scoring{imdbScore imdbVotes tmdbScore tmdbPopularity}
          externalIds{imdbId tmdbId}
          credits{name role characterName}
        }
        us: offers(country:US,platform:WEB){monetizationType package{packageId clearName icon}}
        in: offers(country:IN,platform:WEB){monetizationType package{packageId clearName icon}}
        gb: offers(country:GB,platform:WEB){monetizationType package{packageId clearName icon}}
        ca: offers(country:CA,platform:WEB){monetizationType package{packageId clearName icon}}
        au: offers(country:AU,platform:WEB){monetizationType package{packageId clearName icon}}
        de: offers(country:DE,platform:WEB){monetizationType package{packageId clearName icon}}
        fr: offers(country:FR,platform:WEB){monetizationType package{packageId clearName icon}}
        jp: offers(country:JP,platform:WEB){monetizationType package{packageId clearName icon}}
      }
    }
  }
`;

const PACKAGES_QUERY = `
  query OrvixPackages($country:Country!){
    packages(country:$country,platform:WEB){packageId clearName shortName icon}
  }
`;

type PackageInfo = { packageId: number; clearName: string; shortName: string; icon?: string | null; country: string };
const PACKAGE_REGIONS = ["US", "IN", "GB", "CA", "AU", "DE", "FR", "JP"] as const;
let packageSnapshot: { expires: number; all: PackageInfo[] } | null = null;
let packageInflight: Promise<PackageInfo[]> | null = null;

async function allPackages(): Promise<PackageInfo[]> {
  if (packageSnapshot && packageSnapshot.expires > Date.now()) return packageSnapshot.all;
  if (packageInflight) return packageInflight;
  packageInflight = (async () => {
    const settled = await Promise.allSettled(
      PACKAGE_REGIONS.map((country) =>
        gql<{ packages: Omit<PackageInfo, "country">[] }>(PACKAGES_QUERY, { country }, 24 * 60 * 60 * 1000)
      )
    );
    const all: PackageInfo[] = [];
    settled.forEach((res, i) => {
      if (res.status !== "fulfilled") return;
      for (const p of res.value.packages || []) {
        if (p.shortName) all.push({ ...p, country: PACKAGE_REGIONS[i] });
      }
    });
    packageSnapshot = { expires: Date.now() + 24 * 60 * 60 * 1000, all };
    return all;
  })().finally(() => { packageInflight = null; });
  return packageInflight;
}

// JustWatch TitleFilter.packages takes 3-letter provider codes (nfx, cru, jhs…)
// scoped to a country, NOT numeric packageIds. Numeric ids are silently ignored.
async function providerFilter(packages: (number | string)[]): Promise<{ codes: string[]; country: string } | null> {
  const ids = new Set(packages.map(Number).filter((n) => Number.isFinite(n)));
  if (!ids.size) return null;
  const matched = (await allPackages()).filter((p) => ids.has(p.packageId));
  if (!matched.length) return null;
  const byCountry = new Map<string, PackageInfo[]>();
  for (const p of matched) {
    const list = byCountry.get(p.country) || [];
    list.push(p);
    byCountry.set(p.country, list);
  }
  const [country, best] = [...byCountry.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  const codes = [...new Set(best.map((p) => p.shortName))];
  return { codes, country };
}

const cache = new Map<string, { expires: number; value: unknown }>();
const inflight = new Map<string, Promise<unknown>>();
const cursors = new Map<string, string[]>();
const jwIndex = new Map<string, string>();

function imageUrl(template: string | null | undefined, profile: string, format = "jpg"): string | null {
  if (!template) return null;
  return `${IMAGES}${template.replace("{profile}", profile).replace("{format}", format)}`;
}

const iconUrl = (template: string | null | undefined) => imageUrl(template, "s100", "png");

const AD_VARIANT = /with ads|ad-supported|ad supported|kids|amazon channel|apple tv channel|\bchannel\b|justwatch tv/i;

function cleanProviderName(name: string): string {
  return name
    .replace(/ (standard|basic|premium|essential|lite)( with ads)?$/i, "")
    .replace(/ with ads$/i, "")
    .replace(/ Amazon Prime Video$/, "Prime Video")
    .replace(/^Amazon Prime Video$/, "Prime Video")
    .replace(/^Disney Plus$/, "Disney+")
    .replace(/^Apple TV$/, "Apple TV+")
    .replace(/^Paramount Plus( Premium| Essential)?$/, "Paramount+")
    .replace(/^Peacock( Premium)?$/, "Peacock")
    .replace(/^Tubi TV$/, "Tubi")
    .replace(/^Sony Liv$/, "SonyLIV")
    .trim();
}

function indexNode(node: JWNode) {
  const tmdbId = node.content?.externalIds?.tmdbId;
  if (tmdbId && /^\d+$/.test(tmdbId)) jwIndex.set(`${node.objectType === "SHOW" ? "tv" : "movie"}:${tmdbId}`, node.id);
}

async function gql<T>(query: string, variables: Record<string, unknown>, ttl = CACHE_TTL): Promise<T> {
  const key = JSON.stringify([query, variables]);
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value as T;
  const running = inflight.get(key);
  if (running) return running as Promise<T>;

  const request = (async () => {
    const res = await fetch(GRAPHQL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0" },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`JustWatch ${res.status}`);
    const json = (await res.json()) as { data?: T; errors?: { message: string }[] };
    if (json.errors?.length) throw new Error(json.errors[0].message);
    if (!json.data) throw new Error("JustWatch empty response");
    if (cache.size > CACHE_LIMIT) {
      const now = Date.now();
      for (const [k, v] of cache) if (v.expires <= now) cache.delete(k);
      if (cache.size > CACHE_LIMIT) {
        const first = cache.keys().next().value;
        if (first) cache.delete(first);
      }
    }
    cache.set(key, { expires: Date.now() + ttl, value: json.data });
    return json.data;
  })().finally(() => inflight.delete(key));

  inflight.set(key, request);
  return request;
}

function jwFilter(q: CatalogQuery) {
  const filter: Record<string, unknown> = {};
  const objectTypes: string[] = q.type === "movie" ? ["MOVIE"] : q.type === "tv" ? ["SHOW"] : ["MOVIE", "SHOW"];
  filter.objectTypes = objectTypes;

  const genre = q.genreId != null && q.genreId !== "" ? idToJw.get(Number(q.genreId)) : undefined;
  if (genre) filter.genres = [genre];
  if (q.query?.trim()) filter.searchQuery = q.query.trim();
  const min = q.minYear;
  const max = q.maxYear;
  if (min || max) filter.releaseYear = { ...(min ? { min } : {}), ...(max ? { max } : {}) };
  return filter;
}

function jwSort(sort: CatalogSort = "popular"): JWSort {
  if (sort === "trending") return "TRENDING";
  if (sort === "top_rated") return "IMDB_SCORE";
  if (sort === "newest") return "RELEASE_YEAR";
  return "POPULAR";
}

function mapItem(node: JWNode, order: number): MediaItem | null {
  indexNode(node);
  const c = node.content;
  const tmdbId = Number(c?.externalIds?.tmdbId);
  if (!tmdbId || !c?.title) return null;
  const isShow = node.objectType === "SHOW";
  const poster = imageUrl(c.posterUrl, "s332");
  if (!poster) return null;
  const shortCodes = (c.genres || []).map((g) => g.shortName);
  const genreIds = [...new Set(shortCodes.flatMap((code) => jwToIds.get(code) || []))];
  const genres = (c.genres || []).map((g) => ({
    id: (jwToIds.get(g.shortName) || [0])[0],
    name: g.translation || g.shortName,
  })).filter((g) => g.id);
  const date = c.originalReleaseDate || (c.originalReleaseYear ? `${c.originalReleaseYear}-01-01` : undefined);
  const score = c.scoring?.tmdbScore ?? c.scoring?.imdbScore ?? 0;
  return {
    id: tmdbId,
    ...(isShow ? { name: c.title, first_air_date: date } : { title: c.title, release_date: date }),
    overview: c.shortDescription || "",
    poster_path: poster,
    backdrop_path: imageUrl(c.backdrops?.[0]?.backdropUrl, "s1440"),
    vote_average: Math.round(score * 10) / 10,
    vote_count: Math.round(c.scoring?.imdbVotes || 0),
    genre_ids: genreIds,
    genres,
    media_type: isShow ? "tv" : "movie",
    popularity: c.scoring?.tmdbPopularity ? Math.round(c.scoring.tmdbPopularity * 10) / 10 : Math.max(1, 200 - order),
    original_language: "en",
    original_title: isShow ? undefined : c.originalTitle || c.title,
    original_name: isShow ? c.originalTitle || c.title : undefined,
  };
}

export async function catalogList(q: CatalogQuery): Promise<MediaListResponse> {
  const page = Math.max(1, Math.min(50, q.page || 1));
  const perPage = Math.max(1, Math.min(50, q.perPage || 24));
  const language = "en";
  const newest = q.sort === "newest";
  const filter = jwFilter(q);
  let country = q.region || "US";
  if (q.packages?.length) {
    const target = await providerFilter(q.packages);
    if (!target) return { page, results: [], total_pages: 0, total_results: 0, hasNext: false };
    country = target.country;
    filter.packages = target.codes;
  }
  // JustWatch RELEASE_YEAR surfaces unreleased stubs without posters or TMDB IDs.
  // For newest-first we take the 100 most popular recent titles and sort by release date.
  if (newest) {
    filter.releaseYear = {
      min: q.minYear ?? new Date().getFullYear() - 3,
      max: q.maxYear ?? new Date().getFullYear() + 1,
    };
  }
  const sortBy = newest ? "POPULAR" : jwSort(q.sort);
  const variables = { first: newest ? 100 : perPage, country, language, filter, sortBy };
  const key = JSON.stringify([variables, q.minYear, q.maxYear]);

  if (newest) {
    const pool: PopularPage = await gql(POPULAR_QUERY, variables, 20 * 60 * 1000);
    const items = pool.popularTitles.edges
      .map((e, i) => mapItem(e.node, i))
      .filter((x): x is MediaItem => Boolean(x))
      .sort((a, b) => {
        const ad = a.release_date || a.first_air_date || "";
        const bd = b.release_date || b.first_air_date || "";
        return bd.localeCompare(ad) || b.popularity - a.popularity;
      });
    const start = (page - 1) * perPage;
    return {
      page,
      results: items.slice(start, start + perPage),
      total_pages: Math.max(1, Math.ceil(items.length / perPage)),
      total_results: items.length,
      hasNext: start + perPage < items.length,
    };
  }

  const chain = cursors.get(key) || [];
  let after: string | undefined = chain[page - 2];
  for (let p = chain.length + 1; p <= page - 1; p++) {
    const step: CursorPage = await gql(CURSOR_QUERY, { ...variables, after });
    const cursor: string | undefined = step.popularTitles.pageInfo.endCursor || undefined;
    if (cursor) {
      after = cursor;
      chain[p - 1] = cursor;
    }
    if (!step.popularTitles.pageInfo.hasNextPage) break;
  }
  cursors.set(key, chain);

  const pageRes = await gql<{
    popularTitles: { pageInfo: { hasNextPage: boolean; endCursor: string }; edges: { node: JWNode }[] };
  }>(POPULAR_QUERY, { ...variables, after }, 15 * 60 * 1000);

  const pt = pageRes.popularTitles;
  if (pt.pageInfo.endCursor) chain[page - 1] = pt.pageInfo.endCursor;
  const results = pt.edges.map((e, i) => mapItem(e.node, (page - 1) * perPage + i)).filter((x): x is MediaItem => Boolean(x));
  return {
    page,
    results,
    total_pages: pt.pageInfo.hasNextPage ? page + 10 : page,
    total_results: pt.pageInfo.hasNextPage ? page * perPage + 1 : (page - 1) * perPage + results.length,
    hasNext: pt.pageInfo.hasNextPage,
  };
}

export async function catalogGenres(): Promise<Genre[]> {
  try {
    const res = await gql<{ genres: { shortName: string; translation?: string }[] }>(
      `{genres{shortName translation(language:en)}}`, {}, 24 * 60 * 60 * 1000
    );
    const byCode = new Map(res.genres.map((g) => [g.shortName, g.translation]));
    return JW_GENRES.map((g) => ({ id: g.id, name: byCode.get(g.jw) || g.name }));
  } catch {
    return CATALOG_GENRES;
  }
}

async function resolveJwId(tmdbId: number, type: "movie" | "tv"): Promise<string | null> {
  const key = `${type}:${tmdbId}`;
  const known = jwIndex.get(key);
  if (known) return known;
  const curated = SOUTH_HINDI_JW_IDS.get(tmdbId) || HINDI_DUB_ENGLISH_JW_IDS.get(tmdbId);
  if (curated) return curated;
  const objectType = type === "movie" ? "MOVIE" : "SHOW";
  try {
    const details = await fetch(`https://embedheaven.st/api/v1/${type}/${tmdbId}/details?fields=title,release_date`, {
      cache: "force-cache",
      signal: AbortSignal.timeout(8000),
    }).then((r) => (r.ok ? r.json() : null)) as { title?: string } | null;
    if (!details?.title) return null;
    const found = await gql<{ popularTitles: { edges: { node: JWNode }[] } }>(POPULAR_QUERY, {
      first: 10, country: "US", language: "en", filter: { objectTypes: [objectType], searchQuery: details.title }, sortBy: "POPULAR",
    });
    for (const { node } of found.popularTitles.edges) {
      indexNode(node);
      if (String(node.content?.externalIds?.tmdbId) === String(tmdbId)) return node.id;
    }
  } catch { /* fall through */ }
  return null;
}

type NodeResult = { node: (JWNode & Record<string, JWOffer[]>) | null };

async function fetchNode(jwId: string): Promise<NodeResult["node"]> {
  const res = await gql<NodeResult>(NODE_QUERY, { id: jwId, country: "US", language: "en" });
  return res.node;
}

function offersToProviders(node: JWNode & Record<string, JWOffer[]> | null): WatchProvidersResponse {
  const results: WatchProvidersResponse["results"] = {};
  if (!node) return { id: 0, results };
  const regionCodes = ["us", "in", "gb", "ca", "au", "de", "fr", "jp"] as const;
  for (const code of regionCodes) {
    const offers = node[code];
    if (!Array.isArray(offers)) continue;
    const region: RegionProviders = {};
    const seen = new Set<string>();
    for (const offer of offers) {
      const pid = offer.package?.packageId;
      const rawName = offer.package?.clearName;
      if (!pid || !rawName || AD_VARIANT.test(rawName)) continue;
      const name = cleanProviderName(rawName);
      const bucket = offer.monetizationType === "FLATRATE" ? "flatrate"
        : offer.monetizationType === "RENT" ? "rent"
        : offer.monetizationType === "BUY" ? "buy"
        : offer.monetizationType === "FREE" ? "free" : null;
      if (!bucket) continue;
      const dedupe = `${bucket}-${pid}`;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      const list = (region[bucket] ||= []);
      if (list.some((x) => cleanProviderName(x.provider_name) === name)) continue;
      list.push({ provider_id: pid, provider_name: name, logo_path: iconUrl(offer.package?.icon) });
    }
    if (Object.keys(region).length) {
      const fullPath = node.content?.fullPath || "";
      region.link = `https://www.justwatch.com${fullPath ? fullPath.replace(/^\/[a-z]{2}/, `/${code}`) : `/${code}/search?q=${encodeURIComponent(node.content?.title || "")}`}`;
      results[code.toUpperCase()] = region;
    }
  }
  return { id: Number(node.content?.externalIds?.tmdbId) || 0, results };
}

const actorPhotoCache = new Map<string, string | null>();

async function resolveActorPhoto(name: string): Promise<string | null> {
  const clean = name.trim();
  if (!clean) return null;
  const key = clean.toLowerCase();
  if (actorPhotoCache.has(key)) return actorPhotoCache.get(key) ?? null;

  let photo: string | null = null;
  try {
    const r = await fetch(`https://api.tvmaze.com/search/people?q=${encodeURIComponent(clean)}`, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(3500),
    });
    if (r.ok) {
      const list = (await r.json()) as { person?: { name?: string; image?: { medium?: string; original?: string } } }[];
      const exact = list.find(
        (x) => x.person?.name?.trim().toLowerCase() === key && (x.person?.image?.medium || x.person?.image?.original)
      );
      photo = exact?.person?.image?.medium || exact?.person?.image?.original || null;
    }
  } catch { /* fall through to Wikipedia */ }

  if (!photo) {
    try {
      const slug = encodeURIComponent(clean.replace(/ /g, "_"));
      const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`, {
        headers: { "User-Agent": "Orvix/1.0" },
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(3500),
      });
      if (r.ok) {
        const j = (await r.json()) as { type?: string; thumbnail?: { source?: string } };
        if (j.type !== "disambiguation" && j.thumbnail?.source) {
          photo = j.thumbnail.source;
        }
      }
    } catch { /* ignore */ }
  }

  actorPhotoCache.set(key, photo);
  return photo;
}

export async function catalogDetail(type: "movie" | "tv", tmdbId: number): Promise<MediaDetail | null> {
  const jwId = await resolveJwId(tmdbId, type);
  const node = jwId ? await fetchNode(jwId) : null;
  if (!node?.content) return null;
  const item = mapItem(node, 0);
  if (!item) return null;
  const c = node.content;
  const rawCast = (c.credits || []).filter((p) => p.role === "ACTOR").slice(0, 14);
  const photos = await Promise.all(rawCast.map((p) => resolveActorPhoto(p.name || "")));
  const cast = rawCast.map((p, i) => ({
    id: -(i + 1),
    name: p.name || "",
    character: p.characterName,
    profile_path: photos[i],
    known_for_department: "Acting",
  }));
  const [firstGenre, omdb, engTitle] = await Promise.all([
    Promise.resolve(item.genre_ids?.[0]),
    omdbInfo(c.externalIds?.imdbId, c.title),
    (item.genre_ids?.includes(16) && looksNonEnglishOrRomaji(c.title || ""))
      ? resolveEnglishAnimeTitle(c.title || "")
      : Promise.resolve(null),
  ]);
  const displayTitle = engTitle || item.title || item.name || "";
  const similar = firstGenre
    ? await catalogList({ type, genreId: firstGenre, page: 1, perPage: 12, sort: "popular" })
    : await catalogList({ type, page: 1, perPage: 12, sort: "popular" });
  const imdbRating = omdb?.imdbRating && omdb.imdbRating !== "N/A" ? Number(omdb.imdbRating) : NaN;
  return {
    ...item,
    ...(type === "tv" ? { name: displayTitle } : { title: displayTitle }),
    media_type: type,
    imdb_id: omdb?.imdbID || c.externalIds?.imdbId || undefined,
    vote_average: Number.isFinite(imdbRating) ? imdbRating : item.vote_average,
    vote_count: omdb?.imdbVotes && omdb.imdbVotes !== "N/A"
      ? Number(omdb.imdbVotes.replace(/,/g, "")) : item.vote_count,
    tagline: c.ageCertification ? `Rated ${c.ageCertification}` : undefined,
    runtime: c.runtime || (omdb?.Runtime && omdb.Runtime !== "N/A" ? parseInt(omdb.Runtime, 10) : undefined),
    episode_run_time: c.runtime ? [c.runtime] : undefined,
    status: "Released",
    genres: item.genres || [],
    credits: { cast, crew: [] },
    videos: { results: [] },
    similar: { ...similar, results: similar.results.filter((x) => x.id !== item.id).slice(0, 10) },
    "watch/providers": offersToProviders(node),
  };
}

export async function catalogWatchProviders(type: "movie" | "tv", tmdbId: number): Promise<WatchProvidersResponse> {
  const jwId = await resolveJwId(tmdbId, type);
  const node = jwId ? await fetchNode(jwId) : null;
  return offersToProviders(node);
}

const MAJOR_PLATFORM_ORDER = [
  "netflix", "prime video", "jiohotstar", "hbo max", "disney+", "hulu",
  "apple tv+", "crunchyroll", "paramount+", "peacock", "mubi", "tubi",
  "zee5", "sonyliv", "mx player",
];

export async function catalogPackages(_region = "US"): Promise<ProviderOption[]> {
  const all = await allPackages();
  const skip = /channel|amc|britbox|shudder|curiosity|f1 on|mls on|justwatch tv|sundance|hallmark|lifetime|eros now|outtv|acorn|allblk|a&e|disneynow|theater|theatre|ticket|bookmyshow|district by/i;
  const byBrand = new Map<string, PackageInfo>();
  for (const p of all) {
    if (skip.test(p.clearName) || AD_VARIANT.test(p.clearName)) continue;
    const name = cleanProviderName(p.clearName);
    const key = name.toLowerCase();
    // Prefer US for global services, otherwise keep the first region offering the brand.
    const prev = byBrand.get(key);
    if (!prev || (p.country === "US" && prev.country !== "US")) byBrand.set(key, p);
  }
  const entries = [...byBrand.entries()].map(([key, p]) => ({
    packageId: p.packageId,
    provider_name: cleanProviderName(p.clearName),
    logo_path: iconUrl(p.icon),
    rank: MAJOR_PLATFORM_ORDER.findIndex((k) => key.includes(k)),
  })).filter((p) => p.rank >= 0);
  entries.sort((a, b) => a.rank - b.rank || a.provider_name.localeCompare(b.provider_name));
  return entries.slice(0, 30).map((p) => ({
    provider_id: p.packageId,
    provider_name: p.provider_name,
    logo_path: p.logo_path,
  }));
}

export async function catalogSearch(query: string, type: CatalogType = "all", page = 1): Promise<MediaListResponse> {
  return catalogList({ query, type, page, sort: "popular", perPage: 30 });
}
