#!/usr/bin/env node
/* Map HDHub listing titles to TMDB candidates. Only high-confidence, exact
 * title/year or identical-poster matches are accepted automatically. */
const fs = require("node:fs/promises");
const path = require("node:path");
const { loadEnvConfig } = require("@next/env");

async function main() {
loadEnvConfig(process.cwd());
const token = process.env.TMDB_READ_ACCESS_TOKEN;
const apiKey = process.env.TMDB_API_KEY;
if (!token && !apiKey) throw new Error("TMDB credentials are not configured in the project environment.");

const [inputPath, outputPath] = process.argv.slice(2);
if (!inputPath || !outputPath) throw new Error("usage: map_hdhub4u_candidates.cjs INPUT.json OUTPUT.json");
const input = JSON.parse(await fs.readFile(inputPath, "utf8"));
const output = path.resolve(outputPath);
try {
  await fs.access(output);
  throw new Error(`refusing to overwrite existing output: ${output}`);
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const normalize = (value) => String(value || "").toLowerCase().normalize("NFKD")
  .replace(/[’'`]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const posterPath = (url) => {
  try { return new URL(url).pathname.split("/").pop().toLowerCase(); }
  catch { return ""; }
};

function titleDetails(entry) {
  const raw = entry.title || "";
  const year = raw.match(/\b(19|20)\d{2}\b/)?.[0] || "";
  const knownSeries = /season|series|web[- ]?series|episode|\bS\d{1,2}\b|\bEP[- ]?\d/i.test(raw)
    || entry.categories.some((category) => /series|web-series/i.test(category));
  let title = raw;
  const yearAt = title.search(/\b(19|20)\d{2}\b/);
  if (yearAt >= 0) title = title.slice(0, yearAt).replace(/[[(\s-]+$/, "");
  else title = title.split(/\s(?:WEB[- ]?DL|DS4K|BluRay|HDRip|DVDRip|Hindi\s*\()/i)[0];
  title = title.replace(/\s*\((?:Season|S\d).*$/i, "").replace(/\s*\[.*$/, "").trim();
  return { query: title, year, expectedType: knownSeries ? "tv" : "movie" };
}

async function tmdbSearch(query, year, expectedType) {
  const url = new URL("https://api.themoviedb.org/3/search/multi");
  url.searchParams.set("query", query);
  url.searchParams.set("include_adult", "false");
  url.searchParams.set("language", "en-US");
  if (year && expectedType === "movie") url.searchParams.set("year", year);
  if (year && expectedType === "tv") url.searchParams.set("first_air_date_year", year);
  if (!token) url.searchParams.set("api_key", apiKey);

  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}`, Accept: "application/json" } : { Accept: "application/json" },
      signal: AbortSignal.timeout(12000),
    });
    if (response.ok) return (await response.json()).results || [];
    if (response.status === 429 || response.status >= 500) {
      const retrySeconds = Number(response.headers.get("retry-after")) || Math.min(20, 2 ** attempt);
      await new Promise((resolve) => setTimeout(resolve, retrySeconds * 1000));
      continue;
    }
    throw new Error(`TMDB search returned HTTP ${response.status}`);
  }
  throw new Error("TMDB search retries exhausted");
}

const cache = new Map();
const results = new Array(input.entries.length);
let next = 0;
let failed = 0;
async function worker() {
  while (true) {
    const index = next++;
    if (index >= input.entries.length) return;
    const entry = input.entries[index];
    const details = titleDetails(entry);
    const cacheKey = `${details.expectedType}:${normalize(details.query)}:${details.year}`;
    try {
      let matches = cache.get(cacheKey);
      if (!matches) {
        matches = await tmdbSearch(details.query, details.year, details.expectedType);
        cache.set(cacheKey, matches);
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
      const expectedPoster = posterPath(entry.poster_url);
      const scored = matches
        .filter((match) => match.media_type === "movie" || match.media_type === "tv")
        .map((match) => {
          const matchTitle = match.title || match.name || "";
          const matchYear = (match.release_date || match.first_air_date || "").slice(0, 4);
          const sameTitle = normalize(matchTitle) === normalize(details.query);
          const samePoster = expectedPoster && posterPath(`https://image.tmdb.org/t/p/w342${match.poster_path || ""}`) === expectedPoster;
          let score = 0;
          if (samePoster) score += 100;
          if (sameTitle) score += 60;
          if (details.year && matchYear === details.year) score += 30;
          if (match.media_type === details.expectedType) score += 20;
          return { match, score, sameTitle, samePoster, sameYear: Boolean(details.year && matchYear === details.year) };
        })
        .sort((a, b) => b.score - a.score);
      const best = scored[0];
      const runnerUp = scored[1];
      const accepted = best && (best.samePoster || (best.sameTitle && best.sameYear));
      const ambiguous = accepted && runnerUp && runnerUp.score === best.score && runnerUp.match.id !== best.match.id;
      results[index] = {
        ...entry,
        tmdb: accepted && !ambiguous ? { id: best.match.id, media_type: best.match.media_type, title: best.match.title || best.match.name, confidence: best.samePoster ? "poster+title" : "exact-title+year" } : null,
        mapping_status: ambiguous ? "ambiguous" : accepted ? "matched" : "unmatched",
      };
    } catch (error) {
      failed++;
      results[index] = { ...entry, tmdb: null, mapping_status: "lookup-error", error: String(error.message || error) };
    }
    if ((index + 1) % 100 === 0 || index + 1 === input.entries.length) {
      console.log(`Mapped ${index + 1}/${input.entries.length}; lookup errors ${failed}`);
    }
  }
}

await Promise.all(Array.from({ length: 6 }, worker));
const summary = results.reduce((counts, entry) => {
  counts[entry.mapping_status] = (counts[entry.mapping_status] || 0) + 1;
  return counts;
}, {});
await fs.writeFile(output, JSON.stringify({ ...input, mapping_summary: summary, entries: results }, null, 2), "utf8");
console.log(`Mapping summary: ${JSON.stringify(summary)}`);
console.log(`Wrote mapped candidate data to ${output}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
