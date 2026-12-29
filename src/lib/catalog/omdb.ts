import "server-only";

type OmdbResponse = {
  Response?: string;
  imdbID?: string;
  imdbRating?: string;
  imdbVotes?: string;
  Rated?: string;
  Runtime?: string;
  Title?: string;
  Year?: string;
};

// Optional enrichment: OMDb provides IMDb ratings (1,000 req/day on the free key).
// Catalog browsing still runs on TMDB / keyless JustWatch.
export async function omdbInfo(imdbId?: string | null, title?: string): Promise<OmdbResponse | null> {
  const key = process.env.OMDB_API_KEY;
  if (!key || (!imdbId && !title)) return null;
  const params = new URLSearchParams({ apikey: key, ...(imdbId ? { i: imdbId } : { t: title || "" }) });
  try {
    const res = await fetch(`https://www.omdbapi.com/?${params.toString()}`, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as OmdbResponse;
    return json.Response === "True" ? json : null;
  } catch {
    return null;
  }
}
