import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { gizmosDev } from "@telus/vite-gizmos/plugin";

export default defineConfig({
  // host: true binds 0.0.0.0 so the Studio preview proxy (and containers
  // generally) can reach the dev server; port 3002 is what Studio exposes.
  // (Not 3000 — the sandbox worker refuses to expose it.)
  // strictPort: if 3002 is squatted (stale server), fail loudly in the dev
  // log rather than silently binding a port the preview never sees.
  server: { port: 3002, host: true, strictPort: true },
  plugins: [
    gizmosDev(),
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tanstackStart(),
    viteReact(),
  ],
});
