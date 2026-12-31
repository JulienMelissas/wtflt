import { data, Link } from "react-router";

export const loader = () => data(null, { status: 404 });

export default function Fucked() {
  return (
    <>
      <h1>You fucked it up.</h1>
      <Link className="small" to="/">Go back home.</Link>
    </>
  )
}