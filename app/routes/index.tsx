import { Form, Link } from "react-router";

export default function Index() {
  return (
    <>
      <h1>Put in an artist you fucking like:</h1>
      <Form method="get" action="/recommend" reloadDocument>
        <label className="sr-only" htmlFor="artist-input">An artist you like:</label>
        <input id="artist-input" name="artist" type="text" placeholder="Like Radiohead" aria-describedby="artist-hint" required />
        <p id="artist-hint" className="hint">We'll find you someone who sounds like them.</p>
        <button className="small" type="submit">Let's fucking go.</button>
      </Form>
      <Link className="small" to="/list">I like more than one fucking artist.</Link>
      <Link className="small" to="/lucky">Fuck it, I'm feeling lucky.</Link>
    </>
  );
}
