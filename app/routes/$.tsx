import { json } from "@remix-run/cloudflare";
import { Link } from "@remix-run/react";

export const loader = () => json(null, { status: 404 });

export default function Fucked() {
  return (
    <>
      <h1>You fucked it up.</h1>
      <Link className="small" to="/">Go back home.</Link>
    </>
  )
}