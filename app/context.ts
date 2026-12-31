import { createContext } from "react-router";

export interface Env {
  LAST_FM_API_KEY?: string,
}

/**
 * Environment variables. On Cloudflare these are set in functions/[[path]].ts,
 * and `npm run dev` falls back to the process environment.
 */
export const envContext = createContext<Env>(
  import.meta.env.DEV ? { LAST_FM_API_KEY: process.env.LAST_FM_API_KEY } : {}
);
