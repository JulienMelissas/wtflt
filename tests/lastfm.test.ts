import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getSimilarArtists } from "~/lastfm";

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

function respond(body: unknown, status = 200) {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  fetchMock.mockResolvedValueOnce(new Response(text, { status }));
}

const requestedUrl = (call = 0) => new URL(String(fetchMock.mock.calls[call][0]));

const artist = (name: string) => ({ name, url: `https://www.last.fm/music/${name}` });

describe("getSimilarArtists", () => {
  it("returns the similar artists", async () => {
    const artists = [artist("Low"), artist("Codeine")];
    respond({ similarartists: { artist: artists, "@attr": { artist: "Slint" } } });

    await expect(getSimilarArtists("slint", "key")).resolves.toEqual({ name: "Slint", artists });
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it.each(["Simon & Garfunkel", "Björk"])("asks for %s over https", async (name) => {
    respond({ similarartists: { artist: [artist("Low")] } });
    await getSimilarArtists(name, "key");

    const url = requestedUrl();
    expect(url.protocol).toBe("https:");
    expect(url.searchParams.get("method")).toBe("artist.getsimilar");
    expect(url.searchParams.get("artist")).toBe(name);
    expect(url.searchParams.get("api_key")).toBe("key");
  });

  it("gives the request an abort signal for the timeout", async () => {
    respond({ similarartists: { artist: [artist("Low")] } });
    await getSimilarArtists("Slint", "key");

    expect(fetchMock.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it("throws without making a request if there's no API key", async () => {
    await expect(getSimilarArtists("Slint", undefined)).rejects.toThrow("LAST_FM_API_KEY is not set");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns null if Last.fm doesn't know the artist", async () => {
    respond({ error: 6, message: "The artist you supplied could not be found" });

    await expect(getSimilarArtists("asdfgh", "key")).resolves.toBeNull();
  });

  it("throws other Last.fm errors with their code and message", async () => {
    respond({ error: 26, message: "Suspended API key" }, 403);

    await expect(getSimilarArtists("Slint", "key")).rejects.toThrow("Last.fm error 26: Suspended API key (HTTP 403)");
  });

  it.each([
    ["a non-JSON response", "<html>Bad Gateway</html>", "non-JSON response (HTTP 502)"],
    ["a null response", "null", "unexpected response (HTTP 502)"],
    ["an unexpected shape", "{}", "unexpected artist.getsimilar response"],
  ])("throws on %s", async (_, body, message) => {
    respond(body, 502);

    await expect(getSimilarArtists("Slint", "key")).rejects.toThrow(message);
  });

  it("keeps the API key out of the error when fetch fails", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch https://ws.audioscrobbler.com/2.0/?api_key=s3cret"));

    const error: Error = await getSimilarArtists("Slint", "s3cret").catch((e) => e);
    expect(error.message).toBe("Last.fm request failed (TypeError)");
    expect(error.cause).toBeUndefined();
  });

  it("falls back to the genre when the similar list is empty", async () => {
    respond({ similarartists: { artist: [] } });
    respond({
      toptags: {
        tag: [{ name: "Seen Live" }, { name: "dream pop" }],
        "@attr": { artist: "Poliça" },
      },
    });
    respond({ topartists: { artist: [artist("POLIÇA"), artist("Beach House")] } });

    // Searched without the cedilla, which Last.fm corrects
    await expect(getSimilarArtists("Polica", "key")).resolves.toEqual({ name: "Poliça", artists: [artist("Beach House")] });

    expect([0, 1, 2].map((call) => requestedUrl(call).searchParams.get("method")))
      .toEqual(["artist.getsimilar", "artist.gettoptags", "tag.gettopartists"]);
    expect(requestedUrl(2).searchParams.get("tag")).toBe("dream pop");
  });

  it("returns an empty list if there are no useful tags", async () => {
    respond({ similarartists: { artist: [] } });
    respond({ toptags: { tag: [{ name: "seen live" }] } });

    await expect(getSimilarArtists("Slint", "key")).resolves.toEqual({ name: undefined, artists: [] });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
