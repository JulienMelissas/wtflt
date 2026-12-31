import { reactRouter } from "@react-router/dev/vite";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ command, mode }) => {
  // `npm run dev` runs in Node, so read the API key from .env (see app/context.ts)
  if (command === "serve") {
    process.env.LAST_FM_API_KEY ??= loadEnv(mode, process.cwd(), "").LAST_FM_API_KEY;
  }

  return {
    // `public` is build output, see scripts/copy-client.js
    publicDir: "static",
    plugins: [reactRouter()],
    resolve: { tsconfigPaths: true },
    // Bundle everything for Cloudflare's runtime, which has no node_modules
    ssr:
      command === "build"
        ? {
            target: "webworker",
            noExternal: true,
            resolve: { conditions: ["workerd", "worker", "module", "browser", "production"] },
          }
        : undefined,
  };
});
