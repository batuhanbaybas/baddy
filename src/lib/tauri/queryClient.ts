import { QueryClient } from "@tanstack/react-query";
import type { AppError } from "@/shared/types";

declare module "@tanstack/react-query" {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- module augmentation (declaration merging) requires an interface
  interface Register {
    /** Every failed Rust call is normalized to an `AppError` by `call()`, so that is what queries and mutations reject with. */
    defaultError: AppError;
  }
}

/**
 * The one QueryClient of the app, tuned for Rust commands instead of HTTP:
 * - `networkMode: "always"`: a command runs on this machine, so the browser's online/offline flag must
 *   never pause it (the default would, when the laptop is offline).
 * - `retry: false`: a command fails for a reason that retrying cannot change (a missing file, a path
 *   outside the project, a conflict); the user sees the error at once instead of after three tries.
 * - Data is stale at once and refetched on window focus: the disk is the source of truth and the agent
 *   changes files in the background. Queries that must not be replaced under the user (an open file)
 *   opt out in their own options.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { networkMode: "always", retry: false, staleTime: 0, refetchOnWindowFocus: true },
      mutations: { networkMode: "always", retry: false },
    },
  });
}
