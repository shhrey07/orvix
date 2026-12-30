// AUTO-GENERATED - which titles actually have a Hindi audio track on the
// third-party embed, verified through the server list + resolve API.
//  - YES: confirmed Hindi track -> the Hindi dub server/title may be shown.
//  - NO : confirmed no Hindi  -> the Hindi dub server/title is hidden.
//  - unknown: not checked yet -> hide it until a Hindi track is confirmed.
// Regenerate with scripts/gen_verified.py after re-running the crawl.
export const HINDI_YES = new Set<number>([98, 155, 272, 603, 10195, 27205, 49026, 76341, 99861, 100402, 118340, 157336, 256040, 299534, 299536, 350312, 475557, 564147, 587412, 595228, 634649, 690957, 770906, 894803]);

export const HINDI_NO = new Set<number>([120, 121, 122, 597, 1726, 1771, 12445, 19995, 24428, 68721, 140607, 281957, 293660, 438631, 579974, 587030, 634120, 743563, 855400, 858485, 872585, 937020, 1118224, 1383072]);

/** Subset where Hindi is the first audio track, so it auto-plays in Hindi. */
export const HINDI_FIRST_IDS = new Set<number>([603, 256040, 350312, 564147, 587412, 595228, 690957]);

/** "yes" | "no" | "unknown" for whether a Hindi dub exists. */
export function hindiStatus(id: number | string): "yes" | "no" | "unknown" {
  const n = Number(id);
  if (!Number.isFinite(n)) return "unknown";
  if (HINDI_YES.has(n)) return "yes";
  if (HINDI_NO.has(n)) return "no";
  return "unknown";
}

export function isHindiFirst(id: number | string): boolean {
  return HINDI_FIRST_IDS.has(Number(id));
}
