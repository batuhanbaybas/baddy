import type { FileChange, SyncState } from "@/shared/types";

/** The paths git needs to stage or unstage this change: a rename also removes the old path. */
export function pathsOf(file: FileChange): string[] {
  return file.oldPath === null ? [file.path] : [file.path, file.oldPath];
}

/** The staged paths as a set, for quick lookups per row. */
export function stagedSet(staged: readonly string[]): ReadonlySet<string> {
  return new Set(staged);
}

/** Why the Commit button is disabled, in words for the user; `null` when a commit is possible. */
export function commitBlockReason(message: string, stagedCount: number): string | null {
  if (stagedCount === 0) return "Stage at least one file to commit it.";
  if (message.trim() === "") return "Write a commit message.";
  return null;
}

/** The Commit button's text, e.g. "Commit 3 files". */
export function commitLabel(stagedCount: number): string {
  if (stagedCount === 0) return "Commit";
  return `Commit ${String(stagedCount)} ${stagedCount === 1 ? "file" : "files"}`;
}

/** Splits rows into the ones that go into the next commit and the rest, keeping their order. */
export function partitionStaged<T extends { isStaged: boolean }>(rows: readonly T[]): { staged: T[]; unstaged: T[] } {
  return { staged: rows.filter((row) => row.isStaged), unstaged: rows.filter((row) => !row.isStaged) };
}

/** The line under the Push button: what pushing does to the commits that wait. */
export function pushHint(sync: SyncState): string {
  if (!sync.hasUpstream) return "This branch is only on your computer. Publishing sends it to the remote.";
  return sync.ahead === 1
    ? "1 commit is only on your computer."
    : `${String(sync.ahead)} commits are only on your computer.`;
}

/** The Push button's text, or `null` when there is nothing to push (no remote, or everything is already there). */
export function pushLabel(sync: SyncState): string | null {
  if (!sync.hasRemote || sync.ahead === 0) return null;
  if (!sync.hasUpstream) return "Publish branch";
  return `Push ${String(sync.ahead)} ${sync.ahead === 1 ? "commit" : "commits"}`;
}
