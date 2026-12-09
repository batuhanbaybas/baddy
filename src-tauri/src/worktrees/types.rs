//! The shapes shared with the frontend (`src/shared/types/project.ts`).

use serde::{Deserialize, Serialize};

/// A workspace's own folder (`WorkspaceFolder` in src/shared/types/project.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceFolder {
    /// Absolute, canonical path of the worktree.
    pub path: String,
    /// The branch checked out in it, e.g. `baddy/lisbon`.
    pub branch: String,
    /// The branch it was created from, if the project was on one (not on a detached HEAD).
    pub base_branch: Option<String>,
}

/// What would be lost by removing a workspace folder.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceFolderStatus {
    /// Whether the folder still exists.
    pub exists: bool,
    /// Files with uncommitted changes (including new, untracked files).
    pub uncommitted_files: usize,
}
