import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { HINDI_DUB_ENGLISH_MOVIES, HINDI_DUB_ENGLISH_SERIES } from "./hindiDub";
import { SOUTH_HINDI_CLASSICS, SOUTH_HINDI_MOVIES, SOUTH_HINDI_SERIES } from "./southHindi";
import { hindiStatus } from "./hindiVerified";

export type HDHubCandidate = {
  title: string;
  source_url: string;
  poster_url: string;
  categories: string[];
  tmdb?: { id: number; media_type: "movie" | "tv"; title: string; confidence: string } | null;
  mapping_status?: string;
};

type CandidateFile = { entries?: HDHubCandidate[] };
let cachedEntries: HDHubCandidate[] | null = null;

const normalizeTitle = (value: string) => value.toLowerCase().normalize("NFKD")
  .replace(/[^a-z0-9]/g, "");

function listingIdentity(raw: string, categories: string[]) {
  const year = raw.match(/(?:19|20)[0-9]{2}/)?.[0] || "";
  const isTv = /season|series|web[- ]?series|episode|s[0-9]{1,2}|ep[- ]?[0-9]/i.test(raw)
    || categories.some((category) => /series|web-series/i.test(category));
  const yearIndex = raw.search(/(?:19|20)[0-9]{2}/);
  let title = yearIndex >= 0
    ? raw.slice(0, yearIndex).replace(/[([ -]+$/, "")
    : raw.split(/(?: WEB[- ]?DL| DS4K| BluRay| HDRip| DVDRip| Hindi \()/i)[0];
  title = title.replace(/ *\((?:Season|S[0-9]).*$/i, "").replace(/ *\[.*$/, "").trim();
  return { title, year, type: isTv ? "tv" as const : "movie" as const };
}

function getVerifiedTitleMap() {
  const records = [
    ...HINDI_DUB_ENGLISH_MOVIES.map((entry) => ({ id: entry.id, title: entry.title, date: entry.date, type: "movie" as const })),
    ...HINDI_DUB_ENGLISH_SERIES.map((entry) => ({ id: entry.id, title: entry.title, date: entry.date, type: "tv" as const })),
    ...SOUTH_HINDI_MOVIES.map((entry) => ({ id: entry.id, title: entry.title, date: entry.date, type: "movie" as const })),
    ...SOUTH_HINDI_CLASSICS.map((entry) => ({ id: entry.id, title: entry.title, date: entry.date, type: "movie" as const })),
    ...SOUTH_HINDI_SERIES.map((entry) => ({ id: entry.id, title: entry.title, date: entry.date, type: "tv" as const })),
  ].filter((entry) => hindiStatus(entry.id) === "yes");

  const map = new Map<string, typeof records[number] | null>();
  for (const record of records) {
    const key = `${record.type}:${normalizeTitle(record.title)}:${record.date.slice(0, 4)}`;
    map.set(key, map.has(key) ? null : record);
  }
  return map;
}

export async function getHDHubCandidates(): Promise<HDHubCandidate[]> {
  if (cachedEntries) return cachedEntries;
  const filePath = path.join(process.cwd(), "src/lib/catalog/hdhub4u-candidates-full.json");
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as CandidateFile;
    const verifiedMap = getVerifiedTitleMap();
    cachedEntries = (Array.isArray(parsed.entries) ? parsed.entries : []).map((entry) => {
      const identity = listingIdentity(entry.title, entry.categories);
      const verified = identity.year
        ? verifiedMap.get(`${identity.type}:${normalizeTitle(identity.title)}:${identity.year}`)
        : null;
      return verified
        ? {
            ...entry,
            tmdb: { id: verified.id, media_type: verified.type, title: verified.title, confidence: "exact-title-year-and-server-verified" },
            mapping_status: "orvix-audio-verified",
          }
        : entry;
    });
  } catch {
    cachedEntries = [];
  }
  return cachedEntries;
}
