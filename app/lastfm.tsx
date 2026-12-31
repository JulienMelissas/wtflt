const API_BASE = 'https://ws.audioscrobbler.com/2.0/';
const TIMEOUT_MS = 8000;

// Last.fm uses error 6 when it can't find the artist
const ARTIST_NOT_FOUND = 6;

export interface SimilarArtist {
  name: string,
  url: string,
}

interface LastfmResponse {
  error?: number,
  message?: string,
  // artist.getsimilar
  similarartists?: { artist?: SimilarArtist[] },
  // artist.getinfo
  artist?: { similar?: { artist?: SimilarArtist[] } },
}

/**
 * Calls a Last.fm artist method
 *
 * Throws if Last.fm can't be reached or returns an error. Error messages never
 * include the request URL, because it contains the API key.
 *
 * @returns the response, or null if Last.fm doesn't know the artist
 */
async function callLastfm( method: string, artist: string, apiKey?: string ): Promise<LastfmResponse | null> {
  if (!apiKey) {
    throw new Error('LAST_FM_API_KEY is not set');
  }

  const params = new URLSearchParams({
    method,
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

  let data: LastfmResponse | null;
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

  if (!data) {
    throw new Error(`Last.fm returned an unexpected response (HTTP ${status})`);
  }

  return data;
}

/**
 * Gets Similar Artists
 *
 * @param artist
 * @param apiKey
 * @returns the similar artists, or null if Last.fm doesn't know the artist
 */
export async function getSimilarArtists( artist: string, apiKey?: string ): Promise<SimilarArtist[] | null> {
  const data = await callLastfm('artist.getsimilar', artist, apiKey);
  if (!data) {
    return null;
  }

  const similarArtists = data.similarartists?.artist;
  if (!Array.isArray(similarArtists)) {
    throw new Error('Last.fm returned an unexpected artist.getsimilar response');
  }

  if (similarArtists.length) {
    return similarArtists;
  }

  // Some artists (like Poliça) have an empty list here, but a short one in their info
  const info = await callLastfm('artist.getinfo', artist, apiKey);
  const infoArtists = info?.artist?.similar?.artist;
  return Array.isArray(infoArtists) ? infoArtists : [];
}
