import type { D1Database } from "@cloudflare/workers-types";
import { createContext } from "react-router";

export interface Env {
  LAST_FM_API_KEY?: string,
  // Only bound in production, so previews and `npm run dev` don't save searches
  DB?: D1Database,
}

/**
 * Environment variables. On Cloudflare these are set in functions/[[path]].ts,
 * and `npm run dev` falls back to the process environment.
 */
export const envContext = createContext<Env>(
  import.meta.env.DEV ? { LAST_FM_API_KEY: process.env.LAST_FM_API_KEY } : {}
);

/**
 * Keeps the Cloudflare function alive until the promise settles, without
 * holding up the response
 */
export const waitUntilContext = createContext<(promise: Promise<unknown>) => void>(() => {});
