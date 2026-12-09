import { queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/lib/tauri";
import { readBaseFile, readProjectFile } from "@/features/review/api/files";

/**
 * An open file is read once per opening and then left alone: the editor owns its text, and a background
 * re-read (window focus, an interval) must never replace what the user is typing. Reading it again is an
 * explicit act (`removeQueries` + remount, see `FileReviewPanel`), and nothing is kept after it closes.
 */
const readOnceWhileOpen = {
  gcTime: 0,
  staleTime: Infinity,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
} as const;

export function fileQueryOptions(projectPath: string, relativePath: string) {
  return queryOptions({
    queryKey: queryKeys.file(projectPath, relativePath),
    queryFn: () => readProjectFile(projectPath, relativePath),
    ...readOnceWhileOpen,
  });
}

/** The last-commit version of the file: the "before" side of its diff. */
export function baseFileQueryOptions(projectPath: string, relativePath: string) {
  return queryOptions({
    queryKey: queryKeys.baseFile(projectPath, relativePath),
    queryFn: () => readBaseFile(projectPath, relativePath),
    ...readOnceWhileOpen,
  });
}
