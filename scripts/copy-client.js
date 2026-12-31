// Cloudflare Pages serves static files from `public`, so put the client build there.
import { cpSync, rmSync } from "node:fs";

rmSync("public", { recursive: true, force: true });
cpSync("build/client", "public", { recursive: true });
