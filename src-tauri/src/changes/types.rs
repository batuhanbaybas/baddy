//! The shapes of a project's changes, shared with the frontend (`src/shared/types/changes.ts`).

use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum ChangeStatus {
    /// New file (including files git does not track yet).
    Added,
    Modified,
    Deleted,
    Renamed,
}

/// One changed file (`FileChange` in src/shared/types/changes.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileChange {
    /// Path now (for a deleted file: where it was), relative to the project root.
    pub path: String,
    /// Path in `HEAD` when the file was renamed.
    pub old_path: Option<String>,
    pub status: ChangeStatus,
    pub additions: usize,
    pub deletions: usize,
    /// Binary files have no line counts.
    pub is_binary: bool,
}

/// The changed files of a project (`ProjectChanges` in src/shared/types/changes.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectChanges {
    /// `false` for a folder that is not a git repository: there is nothing to compare against.
    pub is_git_repo: bool,
    pub files: Vec<FileChange>,
}

/// A file's content in `HEAD`, the "before" side of its diff (`BaseFile` in src/shared/types/changes.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum BaseFile {
    /// Not a git repository: there is no "before".
    None,
    /// Not in `HEAD` (a new file) is the empty text: every line is an addition.
    Text {
        text: String,
    },
    /// Not committed and ignored by git: it will not be committed or pushed.
    Ignored,
    Binary,
    TooLarge,
}
