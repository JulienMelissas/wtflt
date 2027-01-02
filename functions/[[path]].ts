import { createPagesFunctionHandler } from "@react-router/cloudflare";
import { RouterContextProvider } from "react-router";

// @ts-ignore - only exists after `react-router build`
import * as build from "../build/server/index.js";

export const onRequest = createPagesFunctionHandler({
  build,
  mode: "production",
  getLoadContext: ({ context }) => {
    const { envContext, waitUntilContext } = build.entry.module;
    const provider = new RouterContextProvider();
    provider.set(envContext, context.cloudflare.env);
    provider.set(waitUntilContext, context.cloudflare.ctx.waitUntil);
    return provider;
  },
});
