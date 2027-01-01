import { data, Form, Link } from "react-router";

import { envContext } from "~/context";
import { lookUpArtist, type ArtistLookup } from "~/lastfm";
import { combineRecommendations, MAX_ARTISTS, parseArtists } from "~/recommendations";

import type { Route } from "./+types/list";

export const loader = async ({ context, request }: Route.LoaderArgs) => {
  const artists = parseArtists(new URL(request.url).searchParams.get("artists") ?? "");
  const empty = { artists, error: null, recommendations: [], unknown: [], failed: [] };

  // Nothing put in yet, so just show the form
  if (!artists.length) {
    return data(empty);
  }

  if (artists.length > MAX_ARTISTS) {
    return data({ ...empty, error: `That's too many fucking artists. Pick ${MAX_ARTISTS}.` }, { status: 400 });
  }

  const apiKey = context.get(envContext).LAST_FM_API_KEY;
  const results = await Promise.allSettled(artists.map((artist) => lookUpArtist(artist, apiKey)));

  // Work with whatever Last.fm gives us, and keep track of what it doesn't
  const lookups: ArtistLookup[] = [];
  const unknown: string[] = [];
  const failed: string[] = [];
  results.forEach((result, index) => {
    if (result.status === "rejected") {
      console.error(result.reason instanceof Error ? result.reason.message : result.reason);
      failed.push(artists[index]);
    } else if (!result.value) {
      unknown.push(artists[index]);
    } else {
      lookups.push(result.value);
    }
  });

  if (failed.length === artists.length) {
    return data({ ...empty, error: "Last.fm is fucked right now. Try again later." }, { status: 503 });
  }

  const recommendations = combineRecommendations(lookups);
  if (!recommendations.length) {
    return data({ ...empty, unknown, failed, error: "I've got fucking nothing." }, { status: 404 });
  }

  return data({ ...empty, recommendations, unknown, failed });
};

export default function List({ loaderData }: Route.ComponentProps) {
  const { artists, error, recommendations, unknown, failed } = loaderData;
  const hasResults = recommendations.length > 0;

  return (
    <>
      <h1>{error ?? (hasResults ? "Listen to these fucking artists:" : "Put in all the artists you fucking like:")}</h1>

      {unknown.length > 0 && <p className="hint">Never fucking heard of: {unknown.join(", ")}</p>}
      {failed.length > 0 && <p className="hint">Last.fm fucked up looking for: {failed.join(", ")}</p>}

      {hasResults && (
        <ol className="results">
          {recommendations.map(({ name, url, because }) => (
            <li key={name}>
              <a href={url} target="_blank" rel="noreferrer">{name}</a>
              <p className="hint">Sounds like {because.join(", ")}</p>
            </li>
          ))}
        </ol>
      )}

      <Form method="get" action="/list" reloadDocument>
        <label className={hasResults ? "small" : "sr-only"} htmlFor="artists-input">
          {hasResults ? "Change your fucking list:" : "Artists you like:"}
        </label>
        <textarea
          id="artists-input"
          name="artists"
          rows={5}
          defaultValue={artists.join("\n")}
          placeholder={"Radiohead\nBjörk\nPortishead"}
          aria-describedby="artists-hint"
          required
        />
        <p id="artists-hint" className="hint">One per line, up to {MAX_ARTISTS}.</p>
        <button className="small" type="submit">Let's fucking go.</button>
      </Form>
      <Link className="small" to="/">I only like one fucking artist.</Link>
    </>
  );
}
