import { RouterContextProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { envContext } from "~/context";
import { combineRecommendations, MAX_ARTISTS, parseArtists } from "~/recommendations";
import { loader } from "~/routes/list";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const similar = (name: string, match?: string) => ({ name, url: name, match });

describe("parseArtists", () => {
  it("splits on lines, keeps commas, and skips blanks and repeats", () => {
    expect(parseArtists("Earth, Wind & Fire\r\n\r\n  Low \nlow\n")).toEqual(["Earth, Wind & Fire", "Low"]);
  });
});

describe("combineRecommendations", () => {
  it("puts artists with the most overlap first, then the closest matches", () => {
    expect(combineRecommendations([
      { name: "Slint", similarArtists: [similar("Rodan", "1"), similar("Low", "0.2")] },
      { name: "Codeine", similarArtists: [similar("Bedhead", "0.9"), similar("Low", "0.3")] },
      { name: "Poliça", similarArtists: [similar("Beach House")] },
    ])).toEqual([
      { name: "Low", url: "Low", because: ["Slint", "Codeine"] },
      { name: "Rodan", url: "Rodan", because: ["Slint"] },
      { name: "Bedhead", url: "Bedhead", because: ["Codeine"] },
      { name: "Beach House", url: "Beach House", because: ["Poliça"] },
    ]);
  });

  it("leaves out artists they put in, and counts two spellings once", () => {
    const bjork = { name: "Björk", similarArtists: [similar("Portishead", "1"), similar("Múm", "0.5")] };
    expect(combineRecommendations([
      bjork,
      bjork,
      { name: "Portishead", similarArtists: [similar("björk", "1")] },
    ])).toEqual([{ name: "Múm", url: "Múm", because: ["Björk"] }]);
  });
});

describe("list loader", () => {
  async function list(artists: string[], responses: Record<string, unknown> = {}) {
    const fetchMock = vi.fn(async (input: string) =>
      Response.json(responses[new URL(input).searchParams.get("artist") ?? ""]));
    vi.stubGlobal("fetch", fetchMock);

    const context = new RouterContextProvider();
    context.set(envContext, { LAST_FM_API_KEY: "s3cret" });
    const url = new URL("http://localhost/list");
    url.searchParams.set("artists", artists.join("\r\n"));
    const { data, init } = await loader({ context, request: new Request(url), url, params: {}, pattern: "/list" });

    return { data, status: init?.status, fetchMock };
  }

  const slint = { similarartists: { artist: [similar("Low", "1")], "@attr": { artist: "Slint" } } };
  const broken = { error: 8, message: "Operation failed" };

  it("shows the form without calling Last.fm when nothing was put in", async () => {
    const { data, status, fetchMock } = await list([]);

    expect(data).toMatchObject({ error: null, recommendations: [] });
    expect(status).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("turns down too many artists without calling Last.fm", async () => {
    const { status, fetchMock } = await list(Array.from({ length: MAX_ARTISTS + 1 }, (_, i) => `Artist ${i}`));

    expect(status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("recommends what it can, and says which artists didn't work", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { data } = await list(["slint", "asdfgh", "Oops"], { slint, asdfgh: { error: 6 }, Oops: broken });

    expect(data).toMatchObject({
      error: null,
      recommendations: [{ name: "Low", because: ["Slint"] }],
      unknown: ["asdfgh"],
      failed: ["Oops"],
    });
    expect(log).toHaveBeenCalledOnce();
  });

  it("404s when there's nothing to recommend", async () => {
    const { data, status } = await list(["asdfgh"], { asdfgh: { error: 6 } });

    expect(status).toBe(404);
    expect(data.unknown).toEqual(["asdfgh"]);
  });

  it("503s when every lookup fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { status } = await list(["Oops"], { Oops: broken });

    expect(status).toBe(503);
  });
});
