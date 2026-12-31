import { createPagesFunctionHandler } from "@react-router/cloudflare";
import { RouterContextProvider } from "react-router";

// @ts-ignore - only exists after `react-router build`
import * as build from "../build/server/index.js";

export const onRequest = createPagesFunctionHandler({
  build,
  mode: "production",
  getLoadContext: ({ context }) => new RouterContextProvider(new Map([[build.entry.module.envContext, context.cloudflare.env]])),
});
