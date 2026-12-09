import type { AppError, BaseFile, FileContent } from "@/shared/types";

/** The "before" side of the diff; a failure to read it only costs the diff, never the file. */
export type BaseState = BaseFile | { kind: "error"; message: string };

export type FileContentState =
  | { status: "loading" }
  | { status: "loaded"; content: FileContent; base: BaseState }
  | { status: "error"; error: AppError };

/** The part of a query result that `fileContentState` reads (a `useQuery` result fits). */
export type QueryLike<T> =
  { status: "pending" } | { status: "success"; data: T } | { status: "error"; error: AppError };

/**
 * Combines the file's own read with its last-commit read: shown once both finished, an unreadable file is an
 * error, and an unreadable base only means there is no diff.
 */
export function fileContentState(file: QueryLike<FileContent>, base: QueryLike<BaseFile>): FileContentState {
  if (file.status === "error") return { status: "error", error: file.error };
  if (file.status === "pending" || base.status === "pending") return { status: "loading" };
  return {
    status: "loaded",
    content: file.data,
    base: base.status === "success" ? base.data : { kind: "error", message: base.error.message },
  };
}
