//! What the user can do with git from the review loop: see the branch and which changes are staged,
//! stage or unstage files, commit what is staged, push the branch, discard a file's changes, and list, create, switch and delete local branches (`branches.rs`). Reading uses libgit2 (`status.rs`); the writes
//! run the user's own `git` (`actions.rs`, `sync.rs`), so hooks and config apply as in a terminal. Nothing here
//! forces anything or rewrites history: git refuses a switch that would overwrite changes and a delete that
//! would lose commits, and its reason reaches the user.

mod actions;
mod branches;
mod message;
mod revert;
mod status;
mod sync;
#[cfg(test)]
mod test_support;
mod types;

pub use actions::{commit_staged, stage_files, unstage_files};
pub use branches::{create_branch, delete_branch, list_branches, switch_branch};
pub use message::{clean_commit_message, commit_prompt, staged_diff};
pub use revert::revert_files;
pub use status::git_status;
pub use sync::push_branch;
pub use types::{CommitSummary, GitStatus, SyncState};
