//! What the user can do with git from the review loop: see the branch and which changes are staged,
//! stage or unstage files, commit what is staged, and discard a file's changes. Reading uses libgit2 (`status.rs`); the writes
//! run the user's own `git` (`actions.rs`), so hooks and config apply as in a terminal. Nothing here
//! pushes, switches branches or rewrites history.

mod actions;
mod message;
mod revert;
mod status;
#[cfg(test)]
mod test_support;
mod types;

pub use actions::{commit_staged, stage_files, unstage_files};
pub use message::{clean_commit_message, commit_prompt, staged_diff};
pub use revert::revert_files;
pub use status::git_status;
pub use types::{CommitSummary, GitStatus};
