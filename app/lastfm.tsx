const API_BASE = 'https://ws.audioscrobbler.com/2.0/';
const TIMEOUT_MS = 8000;

// Last.fm uses error 6 when it can't find the artist
const ARTIST_NOT_FOUND = 6;

export interface SimilarArtist {
  name: string,
  url: string,
}

interface SimilarArtistsResponse {
  error?: number,
  message?: string,
  similarartists?: { artist?: SimilarArtist[] },
}

/**
 * Gets Similar Artists
 *
 * Throws if Last.fm can't be reached or returns an error. Error messages never
 * include the request URL, because it contains the API key.
 *
 * @param artist
 * @param apiKey
 * @returns the similar artists, or null if Last.fm doesn't know the artist
 */
export async function getSimilarArtists( artist: string, apiKey?: string ): Promise<SimilarArtist[] | null> {
  if (!apiKey) {
    throw new Error('LAST_FM_API_KEY is not set');
  }

  const params = new URLSearchParams({
    method: 'artist.getsimilar',
    artist,
    api_key: apiKey,
    autocorrect: '1',
    format: 'json',
  });

  let status: number;
  let body: string;
  try {
    const response = await fetch(`${API_BASE}?${params}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    status = response.status;
    body = await response.text();
  } catch (error) {
    throw new Error(`Last.fm request failed (${error instanceof Error ? error.name : 'unknown error'})`);
  }

  let data: SimilarArtistsResponse | null;
  try {
    data = JSON.parse(body);
  } catch {
    throw new Error(`Last.fm returned a non-JSON response (HTTP ${status})`);
  }

  if (data?.error === ARTIST_NOT_FOUND) {
    return null;
  }

  if (data?.error) {
    throw new Error(`Last.fm error ${data.error}: ${data.message} (HTTP ${status})`);
  }

  const similarArtists = data?.similarartists?.artist;
  if (!Array.isArray(similarArtists)) {
    throw new Error(`Last.fm returned an unexpected response (HTTP ${status})`);
  }

  return similarArtists;
}
