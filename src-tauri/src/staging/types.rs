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
