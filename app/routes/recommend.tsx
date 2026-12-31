import { json, redirect } from "@remix-run/cloudflare";
import { useCatch, useLoaderData, Link } from "@remix-run/react";
import { useState } from "react";

import arrayShuffle from "array-shuffle";

import { getSimilarArtists } from "~/lastfm";
import { messages } from "~/assets/messages";

import { Artist } from "~/components/Artist";

export const loader = async ({ context, request }: { context: any, request: any  }) => {
  // Load the API key up
  const LAST_FM_API_KEY = context.LAST_FM_API_KEY;
  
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
    throw json("Last.fm is fucked right now. Try again later.", { status: 503 });
  }

  // Last.fm doesn't know this artist
  if (!lastfmArtists) {
    throw json("Never fucking heard of them.", { status: 404 });
  }

  // Last.fm knows this artist, but not anyone like them
  if (!lastfmArtists.length) {
    throw json("Last.fm has no fucking idea who sounds like them.", { status: 404 });
  }

  // ...if we do have artists, shuffle them
  const similarArtists = arrayShuffle(lastfmArtists);

  // Pass the data on...
  return json({
    artist,
    messages,
    similarArtists,
  });
};

export default function Artists() {
  const { messages, similarArtists } = useLoaderData<typeof loader>();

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

// Shown when the loader throws a response
export function CatchBoundary() {
  const { data } = useCatch();

  return (
    <>
      <h1>{data}</h1>
      <Link className="small" to="/">Pick another artist.</Link>
    </>
  );
}
