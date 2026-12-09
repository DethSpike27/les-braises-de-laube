import handler from "@tanstack/react-start/server-entry";

// Worker entry (`main` in wrangler.toml). TanStack Start handles fetch.
// Platform-dispatched extras go here when you add them: a `scheduled()`
// export for [triggers] crons, exported WorkflowEntrypoint subclasses for
// [[workflows]], exported DurableObject classes for [[durable_objects]].
export default {
  fetch: handler.fetch,
};
