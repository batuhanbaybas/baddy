/** Same shapes as src-tauri/src/changes.rs. "Changes" are the differences from the last commit (HEAD). */

export type ChangeStatus = "added" | "modified" | "deleted" | "renamed";

export type FileChange = {
  /** Path now (for a deleted file: where it was), relative to the project root. */
  path: string;
  /** Path in the last commit when the file was renamed. */
  oldPath: string | null;
  status: ChangeStatus;
  additions: number;
  deletions: number;
  /** Binary files have no line counts. */
  isBinary: boolean;
};

export type ProjectChanges = {
  /** `false` for a folder that is not a git repository: there is nothing to compare against. */
  isGitRepo: boolean;
  files: FileChange[];
};

/** A file's last-commit content: the "before" side of its diff. */
export type BaseFile =
  /** Not a git repository: no diff. */
  | { kind: "none" }
  /** Empty for a file that is new since the last commit. */
  | { kind: "text"; text: string }
  /** Not committed and ignored by git: it will not be committed or pushed. */
  | { kind: "ignored" }
  | { kind: "binary" }
  | { kind: "tooLarge" };
