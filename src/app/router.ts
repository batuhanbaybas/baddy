import { createHashHistory, createRouter } from "@tanstack/react-router";
import { queryClient } from "./queryClient";
import { routeTree } from "./routeTree.gen";

/**
 * Hash history: the Tauri webview has no server that rewrites deep links to index.html,
 * so path-based URLs would break on reload. Hash URLs always resolve to the app.
 */
export const router = createRouter({
  routeTree,
  history: createHashHistory(),
  defaultPreload: "intent",
  // Loaders reach the query cache through the router context (`context.queryClient`).
  context: { queryClient },
});

declare module "@tanstack/react-router" {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- module augmentation (declaration merging) requires an interface
  interface Register {
    router: typeof router;
  }
}
