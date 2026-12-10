/** Same shapes as src-tauri/src/staging/types.rs. */

export type GitStatus = {
  /** `false` for a folder that is not a git repository. */
  isGitRepo: boolean;
  /** The checked-out branch; `null` on a detached HEAD or outside a repository. */
  branch: string | null;
  /** Project-relative paths whose change is staged, i.e. would go into the next commit. */
  staged: string[];
  /** Where the branch stands against the remote. */
  sync: SyncState;
};

/** Whether the branch can be pushed, and how many commits wait to be. */
export type SyncState = {
  /** The repository has a remote to push to. */
  hasRemote: boolean;
  /** The branch follows a remote branch already; when not, the first push publishes it. */
  hasUpstream: boolean;
  /** Commits the remote branch does not have (all of them while the branch is unpublished). */
  ahead: number;
};

/** The commit that was just made. */
export type CommitSummary = {
  /** Abbreviated commit id. */
  id: string;
  /** First line of the message. */
  summary: string;
};
