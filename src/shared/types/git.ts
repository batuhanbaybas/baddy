/** Same shapes as src-tauri/src/staging/types.rs. */

export type GitStatus = {
  /** `false` for a folder that is not a git repository. */
  isGitRepo: boolean;
  /** The checked-out branch; `null` on a detached HEAD or outside a repository. */
  branch: string | null;
  /** Project-relative paths whose change is staged, i.e. would go into the next commit. */
  staged: string[];
};

/** The commit that was just made. */
export type CommitSummary = {
  /** Abbreviated commit id. */
  id: string;
  /** First line of the message. */
  summary: string;
};
