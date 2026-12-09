import type { DirectoryEntry } from "@/shared/types";
import type { FileTreeDirectory } from "@/shared/ui";

/** The minimal shape of a folder's query that `directoryState` reads (a `useQueries` result fits). */
export type DirectoryQuery = { data: readonly DirectoryEntry[] | undefined; error: { message: string } | null };

/** What the tree shows for a folder: its entries once read (kept while re-reading), the error, or "loading". */
export function directoryState(query: DirectoryQuery): FileTreeDirectory {
  if (query.data) return { status: "loaded", entries: query.data };
  if (query.error) return { status: "error", message: query.error.message };
  return { status: "loading" };
}
