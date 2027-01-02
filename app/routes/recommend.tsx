import { data, isRouteErrorResponse, Link, redirect } from "react-router";
import { useState } from "react";

import arrayShuffle from "array-shuffle";

import { envContext, waitUntilContext } from "~/context";
import { getSimilarArtists } from "~/lastfm";
import { cleanArtistName, saveSearch } from "~/searches";
import { messages } from "~/assets/messages";

import { Artist } from "~/components/Artist";

import type { Route } from "./+types/recommend";

export const loader = async ({ context, request }: Route.LoaderArgs) => {
  // Load the API key and the database up
  const { LAST_FM_API_KEY, DB } = context.get(envContext);
  
  // Grab the URL params
  const url = new URL(request.url);
  const artist = url.searchParams.get("artist")?.trim();

  // If no artist, go back home
  if (!artist) {
    return redirect("/");
  }
  
  // Call the API
  let lastfmArtists;
  try {
    lastfmArtists = await getSimilarArtists(artist, LAST_FM_API_KEY);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    throw data("Last.fm is fucked right now. Try again later.", { status: 503 });
  }

  // Save the search, including the ones we can't help with
  if (DB) {
    const name = lastfmArtists?.name ?? cleanArtistName(artist);
    context.get(waitUntilContext)(saveSearch(DB, name, lastfmArtists?.artists.length ?? null));
  }

  // Last.fm doesn't know this artist
  if (!lastfmArtists) {
    throw data("Never fucking heard of them.", { status: 404 });
  }

  // Last.fm knows this artist, but not anyone like them
  if (!lastfmArtists.artists.length) {
    throw data("Last.fm has no fucking idea who sounds like them.", { status: 404 });
  }

  // ...if we do have artists, shuffle them
  const similarArtists = arrayShuffle(lastfmArtists.artists);

  // Pass the data on...
  return {
    artist,
    messages,
    similarArtists,
  };
};

export default function Artists({ loaderData }: Route.ComponentProps) {
  const { messages, similarArtists } = loaderData;

  const [ count, setCount ] = useState(0);

  // Return some different markup if we're out of recommendations
  if (count >= similarArtists.length) {
    return (
      <>
        <h1>Okay, party's over.</h1>
        <Link className="small" to="/">Pick another artist.</Link>
      </>
    );
  }
  
  return (
    <>
      <h1 suppressHydrationWarning>{arrayShuffle(messages).pop()}</h1>
      
      <Artist name={similarArtists[count].name} url={similarArtists[count].url} />

      <button className="small" onClick={() => setCount(count + 1)}>I don't like that fucking artist.</button>
      <Link className="small" to="/">I want to pick another artist.</Link>
    </>
  );
}

// Shown when the loader throws one of the messages above, or something breaks
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return (
    <>
      <h1>{isRouteErrorResponse(error) ? error.data : "Something fucking broke."}</h1>
      <Link className="small" to="/">Pick another artist.</Link>
    </>
  );
}
