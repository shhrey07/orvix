import type { MediaDetail, MediaItem, MediaListResponse } from "@/types/tmdb";

// Curated showcase used only when TMDB credentials are not configured yet.
// All poster/backdrop paths are real TMDB CDN assets.
const raw: Omit<MediaItem, "media_type">[] & { media_type?: "movie" | "tv" }[] = [
  {
    id: 693134, title: "Dune: Part Two", media_type: "movie",
    overview: "Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family. Facing a choice between the love of his life and the fate of the known universe, he endeavors to prevent a terrible future only he can foresee.",
    poster_path: "/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg", backdrop_path: "/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg",
    vote_average: 8.4, vote_count: 5800, release_date: "2024-02-27", genre_ids: [878, 12], popularity: 100, original_language: "en",
  },
  {
    id: 157336, title: "Interstellar", media_type: "movie",
    overview: "The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel and conquer the vast distances involved in an interstellar voyage.",
    poster_path: "/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg", backdrop_path: "/xJHokMbljvjADYdit5fK5VQsXEG.jpg",
    vote_average: 8.7, vote_count: 36000, release_date: "2014-11-05", genre_ids: [12, 18, 878], popularity: 95, original_language: "en",
  },
  {
    id: 872585, title: "Oppenheimer", media_type: "movie",
    overview: "The story of J. Robert Oppenheimer and his role in the development of the atomic bomb.",
    poster_path: "/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg", backdrop_path: "/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg",
    vote_average: 8.1, vote_count: 9200, release_date: "2023-07-19", genre_ids: [18, 36], popularity: 90, original_language: "en",
  },
  {
    id: 27205, title: "Inception", media_type: "movie",
    overview: "Cobb, a skilled thief who commits corporate espionage by infiltrating the subconscious of his targets, is offered a chance to regain his old life as payment for a task considered to be impossible: inception.",
    poster_path: "/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg", backdrop_path: "/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg",
    vote_average: 8.4, vote_count: 38000, release_date: "2010-07-15", genre_ids: [28, 878, 12], popularity: 88, original_language: "en",
  },
  {
    id: 155, title: "The Dark Knight", media_type: "movie",
    overview: "Batman raises the stakes in his war on crime. With the help of Lt. Jim Gordon and District Attorney Harvey Dent, Batman sets out to dismantle the remaining criminal organizations that plague the streets of Gotham.",
    poster_path: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg", backdrop_path: "/nMKdUUepR0i5zn0y1T4CsSB5chy.jpg",
    vote_average: 8.5, vote_count: 33000, release_date: "2008-07-16", genre_ids: [18, 28, 80], popularity: 85, original_language: "en",
  },
  {
    id: 496243, title: "Parasite", media_type: "movie",
    overview: "Greed and class discrimination threaten the newly formed symbiotic relationship between the wealthy Park family and the destitute Kim clan.",
    poster_path: "/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg", backdrop_path: "/TU9NIjwzjoKPwQHoHshkFcQUCG.jpg",
    vote_average: 8.5, vote_count: 21000, release_date: "2019-05-30", genre_ids: [18, 53, 35], popularity: 84, original_language: "ko",
  },
  {
    id: 569094, title: "Spider-Man: Across the Spider-Verse", media_type: "movie",
    overview: "After reuniting with Gwen Stacy, Brooklyn's full-time, friendly neighborhood Spider-Man is catapulted across the Multiverse, where he encounters the Spider Society.",
    poster_path: "/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg", backdrop_path: "/4HodYYKEIsGOdinkGi2Ucz6X9i0.jpg",
    vote_average: 8.5, vote_count: 6200, release_date: "2023-05-31", genre_ids: [16, 28, 12], popularity: 82, original_language: "en",
  },
  {
    id: 792307, title: "Poor Things", media_type: "movie",
    overview: "Brought back to life by an unorthodox scientist, a young woman runs off with a lawyer on a whirlwind adventure across the continents. Free from the prejudices of her times, she grows determined to stand for equality and liberation.",
    poster_path: "/1E5baAaEse26fej7uHcjOgEE2t2.jpg", backdrop_path: "/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg",
    vote_average: 7.8, vote_count: 4300, release_date: "2023-12-07", genre_ids: [18, 35, 10749], popularity: 78, original_language: "en",
  },
  {
    id: 545611, title: "Everything Everywhere All at Once", media_type: "movie",
    overview: "An exhausted Chinese American woman who can't seem to finish her taxes is swept up in an insane adventure, where she alone can save what is important to her by connecting with the lives she could have led in other universes.",
    poster_path: "/kuf6dutpsT0vSVehic3EZIqkOBt.jpg", backdrop_path: "/w3LxiVYdWWRvEVdn5RYq6jIqkb1.jpg",
    vote_average: 7.8, vote_count: 8600, release_date: "2022-03-24", genre_ids: [28, 12, 878], popularity: 76, original_language: "en",
  },
  {
    id: 335984, title: "Blade Runner 2049", media_type: "movie",
    overview: "Thirty years after the events of the first film, a new blade runner, LAPD Officer K, unearths a long-buried secret that has the potential to plunge what's left of society into chaos.",
    poster_path: "/vZloFAK7NmvMGKE7VkF5UHaz0I.jpg", backdrop_path: "/xJHokMbljvjADYdit5fK5VQsXEG.jpg",
    vote_average: 7.6, vote_count: 15000, release_date: "2017-10-04", genre_ids: [878, 18], popularity: 74, original_language: "en",
  },
  {
    id: 120467, title: "The Grand Budapest Hotel", media_type: "movie",
    overview: "The adventures of Gustave H, a legendary concierge at a famous European hotel between the wars, and Zero Moustafa, the lobby boy who becomes his most trusted friend.",
    poster_path: "/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg", backdrop_path: "/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg",
    vote_average: 8.1, vote_count: 16000, release_date: "2014-02-26", genre_ids: [35, 18], popularity: 72, original_language: "en",
  },
  {
    id: 550, title: "Fight Club", media_type: "movie",
    overview: "A ticking-time-bomb insomniac and a slippery soap salesman channel primal male aggression into a shocking new form of therapy. Their concept catches on, with underground fight clubs forming in every town.",
    poster_path: "/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg", backdrop_path: "/hZkgoQYus5vegHoetLkCJzb17zJ.jpg",
    vote_average: 8.4, vote_count: 32000, release_date: "1999-10-12", genre_ids: [18, 53], popularity: 70, original_language: "en",
  },
  {
    id: 1399, title: "Game of Thrones", media_type: "tv",
    overview: "Seven noble families fight for control of the mythical land of Westeros. Friction between the houses leads to full-scale war. All while a very ancient evil awakens in the farthest north.",
    poster_path: "/1XS1oqL89opfnbLl8WnZY1O1uJx.jpg", backdrop_path: "/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg",
    vote_average: 8.4, vote_count: 22000, first_air_date: "2011-04-17", genre_ids: [18, 10765], popularity: 98, original_language: "en",
  },
  {
    id: 66732, title: "Stranger Things", media_type: "tv",
    overview: "When a young boy vanishes, a small town uncovers a mystery involving secret experiments, terrifying supernatural forces and one strange little girl.",
    poster_path: "/49WJfeN0moxb9IPfGn8AIqMGskD.jpg", backdrop_path: "/56v2KjBlU4XaOv9rVYEQypROD7P.jpg",
    vote_average: 8.6, vote_count: 20000, first_air_date: "2016-07-15", genre_ids: [18, 10765], popularity: 96, original_language: "en",
  },
  {
    id: 1396, title: "Breaking Bad", media_type: "tv",
    overview: "A chemistry teacher diagnosed with inoperable lung cancer turns to manufacturing and selling methamphetamine with a former student to secure his family's future.",
    poster_path: "/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg", backdrop_path: "/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg",
    vote_average: 8.9, vote_count: 18000, first_air_date: "2008-01-20", genre_ids: [18, 80], popularity: 92, original_language: "en",
  },
  {
    id: 95396, title: "Severance", media_type: "tv",
    overview: "Mark leads a team of office workers whose memories have been surgically divided between their work and personal lives. When a mysterious colleague appears outside of work, it begins a journey to discover the truth about their jobs.",
    poster_path: "/uKvVjHNqB5VmOrdxqAt2F7J78ED.jpg", backdrop_path: "/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg",
    vote_average: 8.3, vote_count: 3400, first_air_date: "2022-02-17", genre_ids: [18, 9648], popularity: 91, original_language: "en",
  },
  {
    id: 100088, title: "The Last of Us", media_type: "tv",
    overview: "Twenty years after modern civilization has been destroyed, Joel, a hardened survivor, is hired to smuggle Ellie, a 14-year-old girl, out of an oppressive quarantine zone.",
    poster_path: "/uKvVjHNqB5VmOrdxqAt2F7J78ED.jpg", backdrop_path: "/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg",
    vote_average: 8.6, vote_count: 5700, first_air_date: "2023-01-15", genre_ids: [18, 10765], popularity: 89, original_language: "en",
  },
  {
    id: 76479, title: "The Boys", media_type: "tv",
    overview: "A group of vigilantes set out to take down corrupt superheroes who abuse their superpowers.",
    poster_path: "/9ijMGlJKqcslswWUzTEwScm82Gs.jpg", backdrop_path: "/r2J02Z2OpNTctfOSN1Ydgii51I3.jpg",
    vote_average: 8.3, vote_count: 12000, first_air_date: "2019-07-25", genre_ids: [18, 10765], popularity: 87, original_language: "en",
  },
  {
    id: 126308, title: "Shōgun", media_type: "tv",
    overview: "Set in Japan in the year 1600, at the dawn of a century-defining civil war, Lord Yoshii Toranaga is fighting for his life as his enemies on the Council of Regents unite against him.",
    poster_path: "/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg", backdrop_path: "/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg",
    vote_average: 8.5, vote_count: 2200, first_air_date: "2024-02-27", genre_ids: [18, 10765], popularity: 86, original_language: "ja",
  },
];

export const DEMO_ITEMS: MediaItem[] = raw;

export function demoList(results = DEMO_ITEMS): MediaListResponse {
  return { page: 1, results, total_pages: 1, total_results: results.length };
}

export function demoDetail(id: number, type: "movie" | "tv"): MediaDetail {
  const item = DEMO_ITEMS.find((i) => i.id === id) ?? DEMO_ITEMS[0];
  const similar = DEMO_ITEMS.filter((i) => (i.media_type || "movie") === type && i.id !== id).slice(0, 8);
  return {
    ...item,
    media_type: type,
    tagline: type === "movie" ? "A cinematic experience worth your time." : "A series that stays with you.",
    runtime: 148,
    number_of_seasons: 3,
    number_of_episodes: 24,
    status: "Released",
    genres: (item.genre_ids || []).map((gid) => ({ id: gid, name: genreName(gid) })),
    credits: { cast: [], crew: [] },
    videos: { results: [] },
    similar: demoList(similar),
    "watch/providers": { id: item.id, results: demoRegionProviders() },
    seasons: type === "tv" ? [
      { season_number: 1, name: "Season 1", episode_count: 8, poster_path: "/49WJfeN0moxb9IPfGn8AIqMGskD.jpg" },
      { season_number: 2, name: "Season 2", episode_count: 8, poster_path: "/56v2KjBlU4XaOv9rVYEQypROD7P.jpg" },
    ] : undefined,
  };
}

function genreName(id: number) {
  const g: Record<number, string> = {
    12: "Adventure", 16: "Animation", 18: "Drama", 28: "Action", 35: "Comedy", 53: "Thriller",
    80: "Crime", 878: "Science Fiction", 9648: "Mystery", 10749: "Romance", 10765: "Sci-Fi & Fantasy", 36: "History",
  };
  return g[id] || "Drama";
}

export const DEMO_GENRES = [
  { id: 28, name: "Action" }, { id: 12, name: "Adventure" }, { id: 16, name: "Animation" },
  { id: 18, name: "Drama" }, { id: 35, name: "Comedy" }, { id: 53, name: "Thriller" },
  { id: 878, name: "Science Fiction" }, { id: 9648, name: "Mystery" }, { id: 10765, name: "Sci-Fi & Fantasy" },
];

export const DEMO_PERSON = {
  id: 6194,
  name: "Cillian Murphy",
  biography: "Cillian Murphy is an Irish actor known for his collaborations with Christopher Nolan, including Inception, Dunkirk, and Oppenheimer, for which he won the Academy Award for Best Actor. He also starred as Thomas Shelby in the series Peaky Blinders.",
  profile_path: null,
  birthday: "1976-05-25",
  place_of_birth: "Douglas, Cork, Ireland",
  known_for_department: "Acting",
  combined_credits: { cast: DEMO_ITEMS, crew: [] },
};

// Demo provider catalog for preview mode (live mode uses TMDB / JustWatch data)
export const DEMO_PROVIDERS = [
  { provider_id: 8, provider_name: "Netflix", logo_path: null },
  { provider_id: 9, provider_name: "Amazon Prime Video", logo_path: null },
  { provider_id: 337, provider_name: "Disney Plus", logo_path: null },
  { provider_id: 350, provider_name: "Apple TV+", logo_path: null },
  { provider_id: 1899, provider_name: "Max", logo_path: null },
  { provider_id: 15, provider_name: "Hulu", logo_path: null },
  { provider_id: 2303, provider_name: "Paramount Plus", logo_path: null },
  { provider_id: 73, provider_name: "Tubi TV", logo_path: null },
  { provider_id: 300, provider_name: "Pluto TV", logo_path: null },
  { provider_id: 2, provider_name: "Apple TV", logo_path: null },
  { provider_id: 283, provider_name: "Crunchyroll", logo_path: null },
  { provider_id: 207, provider_name: "The Roku Channel", logo_path: null },
];

export const DEMO_WATCH_LINK = "https://www.themoviedb.org/movie/693134/watch?locale=US";

export function demoRegionProviders() {
  return {
    US: {
      link: DEMO_WATCH_LINK,
      flatrate: DEMO_PROVIDERS.slice(0, 5),
      rent: [DEMO_PROVIDERS[1], DEMO_PROVIDERS[3], DEMO_PROVIDERS[7]],
      buy: [DEMO_PROVIDERS[1], DEMO_PROVIDERS[3]],
      free: [DEMO_PROVIDERS[7], DEMO_PROVIDERS[8]],
    },
    IN: {
      link: "https://www.themoviedb.org/movie/693134/watch?locale=IN",
      flatrate: [DEMO_PROVIDERS[0], DEMO_PROVIDERS[1], DEMO_PROVIDERS[2], DEMO_PROVIDERS[4]],
      rent: [DEMO_PROVIDERS[1], DEMO_PROVIDERS[3]],
      buy: [DEMO_PROVIDERS[1]],
    },
    GB: {
      link: "https://www.themoviedb.org/movie/693134/watch?locale=GB",
      flatrate: [DEMO_PROVIDERS[0], DEMO_PROVIDERS[1], DEMO_PROVIDERS[4]],
      rent: [DEMO_PROVIDERS[3]],
      buy: [DEMO_PROVIDERS[3]],
    },
  };
}

export const DEMO_SEASONS = [
  {
    id: 1, season_number: 1, name: "Season 1",
    overview: "The story begins.",
    poster_path: "/49WJfeN0moxb9IPfGn8AIqMGskD.jpg",
    episodes: Array.from({ length: 8 }, (_, i) => ({
      id: 1000 + i + 1,
      episode_number: i + 1,
      season_number: 1,
      name: ["The Vanishing", "The Code", "The Stranger", "Into the Dark", "The Signal", "Parallel", "The Truth", "The Beginning"][i],
      overview: "An unexpected discovery pulls the team deeper into a mystery that changes everything.",
      still_path: [" /56v2KjBlU4XaOv9rVYEQypROD7P.jpg".trim(), "/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg", "/xJHokMbljvjADYdit5fK5VQsXEG.jpg", "/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg", "/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg", "/TU9NIjwzjoKPwQHoHshkFcQUCG.jpg", "/4HodYYKEIsGOdinkGi2Ucz6X9i0.jpg", "/w3LxiVYdWWRvEVdn5RYq6jIqkb1.jpg"][i],
      runtime: 52,
      vote_average: 8.4,
      air_date: `2024-0${(i % 8) + 1}-15`,
    })),
  },
];
