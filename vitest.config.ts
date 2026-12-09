import { defineConfig } from "vitest/config";

// Deliberately SEPARATE from vite.config.ts.
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    alias: {
      "cloudflare:workers": new URL("./src/test/mock-cf-workers.ts", import.meta.url).pathname,
    },
  },
});
