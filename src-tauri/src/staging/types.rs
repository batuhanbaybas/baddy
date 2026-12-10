//! The shapes of the git panel, shared with the frontend (`src/shared/types/git.ts`).

use serde::Serialize;

/// The branch and the staged files of a project (`GitStatus` in src/shared/types/git.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GitStatus {
    /// `false` for a folder that is not a git repository.
    pub is_git_repo: bool,
    /// The checked-out branch; `None` on a detached `HEAD` or outside a repository.
    pub branch: Option<String>,
    /// Paths (relative to the project root) whose change is in the index, i.e. would be committed.
    pub staged: Vec<String>,
    /// Where the branch stands against the remote.
    pub sync: SyncState,
}

/// Whether the branch can be pushed, and how many commits wait to be (`SyncState` in src/shared/types/git.ts).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncState {
    /// The repository has a remote to push to.
    pub has_remote: bool,
    /// The branch follows a remote branch already; when not, the first push publishes it.
    pub has_upstream: bool,
    /// Commits on this branch that the remote branch does not have (all of them while unpublished).
    pub ahead: u32,
}

impl SyncState {
    /// Nothing to push to, as outside a repository.
    pub const NONE: Self = Self {
        has_remote: false,
        has_upstream: false,
        ahead: 0,
    };
}

/// The commit that was just made (`CommitSummary` in src/shared/types/git.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CommitSummary {
    /// Abbreviated commit id.
    pub id: String,
    /// First line of the message.
    pub summary: String,
}
