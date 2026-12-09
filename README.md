# tanstack-start-app

The recommended starting point for a full-stack Gizmo: [TanStack Start](https://tanstack.com/start)
(server-rendered React, file-based routing) + [TanStack Query](https://tanstack.com/query),
built with `@cloudflare/vite-plugin` and deployed to Gizmos as a pre-built worker.

The template is deliberately minimal: **one placeholder page**
(`src/routes/index.tsx`) meant to be overwritten by whatever you're building,
with the wiring already in place — TanStack Query on the router
(`src/router.tsx`), a provisioned D1 database (`env.DB`), and dev-parity for
Gizmos-custom bindings via [`@telus/vite-gizmos`](../../packages/vite-gizmos).

Crons (`[triggers]` + `scheduled()`), durable workflows (`[[workflows]]` +
`WorkflowEntrypoint`), and Durable Objects all bolt on via `wrangler.toml` +
`src/server.ts` when you need them — see the platform guide.

## Develop

```bash
# one-time: build the local vite-gizmos package
cd ../../packages/vite-gizmos && pnpm install && pnpm build

cd ../../examples/tanstack-start-app
pnpm install
pnpm dev            # http://localhost:3002 (vite.config.ts pins 3002, strictPort)
```

Dev runs your worker in workerd via `@cloudflare/vite-plugin`: D1 is
provisioned locally by miniflare from `wrangler.toml`.

## Deploy

```bash
pnpm build
gizmos push
```

The build emits `dist/server` (a pre-bundled worker, served verbatim by the
loader with `nodejs_compat`) and `dist/client` (static assets). The CLI detects
that shape and pushes `wrangler.toml` + `dist/` — no source upload, no
platform-side re-bundling.

One non-obvious wiring detail: gizmos-custom bindings (`[[gizmos_ai]]`,
`[[gizmos_api_keys]]`, `[[gizmos_containers]]`) are read through the
`gizmos(env)` accessor from `@telus/vite-gizmos` — miniflare can't represent
them on `env` in dev, so the accessor returns local shims there and the
loader-injected objects in prod. Standard bindings (D1/KV/R2) stay plain
`env.DB` everywhere.
