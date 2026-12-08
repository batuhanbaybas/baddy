/** Exactly the same shape as `LocalProject` in src-tauri/src/projects.rs (camelCase). */
export type LocalProject = {
  /** Absolute path of the project root (the repository root when the folder is inside a git repo). */
  path: string;
  /** Default display name: the root folder's name. */
  name: string;
  isGitRepo: boolean;
  /** `origin` remote URL, if any. */
  remoteUrl: string | null;
  /** Currently checked-out branch, if any. */
  branch: string | null;
};
