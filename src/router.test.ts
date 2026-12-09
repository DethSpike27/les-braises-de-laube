import { describe, expect, it } from "vitest";
import { getRouter } from "./router";

// The scaffold's example test — keep it, extend it, or replace it once you
// have something of your own to pin. It exists so `pnpm test` proves itself
// on a fresh gizmo instead of reporting "no test files found".
//
// It is also a real smoke test, not a tautology: getRouter() pulls in
// routeTree.gen.ts and every route module underneath it, so a route file that
// fails to import — a bad path, a broken `createFileRoute`, a stale generated
// tree — fails here rather than at first request.
describe("getRouter", () => {
  it("builds a router from the generated route tree", () => {
    const router = getRouter();

    expect(router.routesById["/"]).toBeDefined();
  });

  it("wires a query client onto the router context", () => {
    const router = getRouter();

    expect(router.options.context.queryClient).toBeDefined();
  });
});
