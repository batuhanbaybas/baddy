import type { FileTreeDirectory } from "@/shared/ui";

/**
 * Folders that were just opened and still need reading: opened now but not before, and not already
 * read or being read. A folder that failed is read again, so collapsing and reopening it retries.
 */
export function foldersToLoad(
  previous: ReadonlySet<string>,
  next: ReadonlySet<string>,
  directories: ReadonlyMap<string, FileTreeDirectory>,
): string[] {
  return [...next].filter((path) => {
    if (previous.has(path)) return false;
    const status = directories.get(path)?.status;
    return status === undefined || status === "error";
  });
}

/** The folders to read again on refresh: the root and every open folder, root first. */
export function foldersToRefresh(expanded: ReadonlySet<string>): string[] {
  return ["", ...[...expanded].filter((path) => path !== "").sort()];
}
