import { defineConfig } from "vitest/config";

// Separate from vite.config.ts, so the React Router plugin doesn't run in tests
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: { environment: "node" },
});
