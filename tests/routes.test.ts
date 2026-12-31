import { RouterContextProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { envContext } from "~/context";
import { loader as notFoundLoader } from "~/routes/$";
import { loader as luckyLoader } from "~/routes/lucky";
import { loader as recommendLoader } from "~/routes/recommend";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function lastfmReturns(body: unknown) {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(body)));
}

function recommend(query: string) {
  const context = new RouterContextProvider();
  context.set(envContext, { LAST_FM_API_KEY: "s3cret" });
  const url = new URL(`http://localhost/recommend${query}`);
  const request = new Request(url);

  return recommendLoader({ context, request, url, params: {}, pattern: "/recommend" });
}

describe("recommend loader", () => {
  it("returns the similar artists", async () => {
    const artists = [{ name: "Low", url: "low" }, { name: "Codeine", url: "codeine" }];
    lastfmReturns({ similarartists: { artist: artists } });

    const result = await recommend("?artist=Slint");

    expect(result).toMatchObject({ artist: "Slint" });
    const { similarArtists } = result as Exclude<typeof result, Response>;
    expect(similarArtists).toHaveLength(artists.length);
    expect(similarArtists).toEqual(expect.arrayContaining(artists));
  });

  it.each(["", "?artist=%20%20"])("redirects home without an artist (%j)", async (query) => {
    const response = await recommend(query) as Response;

    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/");
  });

  it.each([
    ["an unknown artist", { error: 6 }, "Never fucking heard of them."],
    [
      "an artist with no matches",
      // The same response answers the genre fallback, which finds no tags
      { similarartists: { artist: [] } },
      "Last.fm has no fucking idea who sounds like them.",
    ],
  ])("throws a 404 for %s", async (_, body, message) => {
    lastfmReturns(body);

    await expect(recommend("?artist=Slint")).rejects.toMatchObject({ data: message, init: { status: 404 } });
  });

  it("throws a 503 and logs why if Last.fm fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    lastfmReturns({ error: 26, message: "Suspended API key" });

    await expect(recommend("?artist=Slint")).rejects.toMatchObject({
      data: "Last.fm is fucked right now. Try again later.",
      init: { status: 503 },
    });
    expect(log).toHaveBeenCalledExactlyOnceWith("Last.fm error 26: Suspended API key (HTTP 200)");
  });
});

describe("other loaders", () => {
  it("404s on unknown paths", () => {
    expect(notFoundLoader().init?.status).toBe(404);
  });

  it("sends the lucky to Rick Astley", async () => {
    const response = await luckyLoader();

    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("https://www.last.fm/music/Rick+Astley/_/Never+Gonna+Give+You+Up");
  });
});
