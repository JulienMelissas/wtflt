import type { D1Database } from '@cloudflare/workers-types';

/**
 * Cleans up what someone typed, for when Last.fm can't tell us the artist's real name
 */
export function cleanArtistName( artist: string ): string {
  return artist.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 200);
}

/**
 * Saves a search for analytics. Never throws, because a search should work without it.
 *
 * @param results how many artists we found, or null if Last.fm doesn't know the artist
 */
export async function saveSearch( db: D1Database, artist: string, results: number | null ): Promise<void> {
  try {
    await db.prepare('INSERT INTO searches (artist, results) VALUES (?, ?)').bind(artist, results).run();
  } catch (error) {
    console.error(`Saving the search failed: ${error instanceof Error ? error.message : error}`);
  }
}
