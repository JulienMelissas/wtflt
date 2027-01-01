import type { ArtistLookup } from "~/lastfm";

// Each artist takes up to 3 Last.fm requests, and Cloudflare allows 50 per page
export const MAX_ARTISTS = 10;

const MAX_RECOMMENDATIONS = 30;

export interface Recommendation {
  name: string,
  url: string,
  // Which of the artists they put in this one sounds like
  because: string[],
}

/**
 * Splits up a list with one artist per line, skipping blanks and repeats.
 * Commas don't count, because of Earth, Wind & Fire.
 */
export function parseArtists( list: string ): string[] {
  const artists = new Map<string, string>();
  for (const line of list.split(/\r?\n/)) {
    const artist = line.trim();
    if (artist && !artists.has(artist.toLowerCase())) {
      artists.set(artist.toLowerCase(), artist);
    }
  }
  return [...artists.values()];
}

/**
 * Combines similar artists into one list. Artists who sound like the most of
 * the artists put in come first, then the closest matches.
 */
export function combineRecommendations( lookups: ArtistLookup[] ): Recommendation[] {
  // Two spellings of one artist shouldn't count twice
  const liked = new Map(lookups.map((lookup) => [lookup.name.toLowerCase(), lookup]));
  const found = new Map<string, Recommendation & { score: number }>();

  for (const { name: likedName, similarArtists } of liked.values()) {
    for (const { name, url, match } of similarArtists) {
      const key = name.toLowerCase();
      if (liked.has(key)) {
        continue;
      }

      const recommendation = found.get(key) ?? { name, url, because: [], score: 0 };
      recommendation.because.push(likedName);
      recommendation.score += Number(match) || 0;
      found.set(key, recommendation);
    }
  }

  return [...found.values()]
    .sort((a, b) => b.because.length - a.because.length || b.score - a.score)
    .slice(0, MAX_RECOMMENDATIONS)
    .map(({ name, url, because }) => ({ name, url, because }));
}
