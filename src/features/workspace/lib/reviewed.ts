import { pathAfterMove } from "@/features/workspace/lib/entries";
import type { FileChange } from "@/shared/types";

/** The files a workspace's user marked as reviewed: path → the fingerprint of the change when it was marked. */
export type ReviewMarks = Readonly<Record<string, string>>;

/**
 * What a change looked like when it was reviewed: its kind and line counts. When the agent changes the file
 * again, the fingerprint differs and the file is shown as "updated" instead of staying reviewed.
 * (An edit that keeps the same counts, e.g. one line swapped for another, is not noticed.)
 */
export function fingerprint(file: FileChange): string {
  return `${file.status}:${String(file.additions)}:${String(file.deletions)}`;
}

/** `pending`: not reviewed yet. `reviewed`: marked, and unchanged since. `updated`: marked, but changed again since. */
export type ReviewState = "pending" | "reviewed" | "updated";

export function reviewStateOf(file: FileChange, marks: ReviewMarks): ReviewState {
  const mark = marks[file.path];
  if (mark === undefined) return "pending";
  return mark === fingerprint(file) ? "reviewed" : "updated";
}

/** How many of the changes are reviewed (and unchanged since), for "3 of 8 files reviewed". */
export function reviewProgress(files: readonly FileChange[], marks: ReviewMarks): { reviewed: number; total: number } {
  return { reviewed: files.filter((file) => reviewStateOf(file, marks) === "reviewed").length, total: files.length };
}

/** The marks with these changes marked as reviewed as they are now. */
export function markReviewed(marks: ReviewMarks, files: readonly FileChange[]): ReviewMarks {
  return { ...marks, ...Object.fromEntries(files.map((file) => [file.path, fingerprint(file)])) };
}

/** The marks without these paths; the same object when none was marked. */
export function unmarkReviewed(marks: ReviewMarks, paths: readonly string[]): ReviewMarks {
  if (!paths.some((path) => path in marks)) return marks;
  return Object.fromEntries(Object.entries(marks).filter(([path]) => !paths.includes(path)));
}

/** The marks after `from` was renamed or moved to `to`: the mark follows the file (or everything in a folder). */
export function moveMarks(marks: ReviewMarks, from: string, to: string): ReviewMarks {
  const entries = Object.entries(marks);
  const moved = entries.map(([path, mark]) => [pathAfterMove(path, from, to), mark] as const);
  return moved.some(([path], index) => path !== entries[index]?.[0]) ? Object.fromEntries(moved) : marks;
}

/** Splits changes by whether they still need a look (`pending` and `updated`) or are done (`reviewed`), in order. */
export function splitByReview<T extends { state: ReviewState }>(rows: readonly T[]): { todo: T[]; done: T[] } {
  return { todo: rows.filter((row) => row.state !== "reviewed"), done: rows.filter((row) => row.state === "reviewed") };
}
