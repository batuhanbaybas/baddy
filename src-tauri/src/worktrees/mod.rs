//! Each workspace of a git project works in its own git worktree: a separate folder on its own branch
//! (`baddy/<name>`), created from the project's current commit. Switching workspaces then never touches
//! files on disk, and agents in different workspaces never edit the same folder.
//!
//! These are the only git operations that write. They run the user's own `git` (not libgit2), so their
//! hooks, LFS filters and config apply exactly as in a terminal. Reading stays in `changes.rs` (git2).

mod create;
mod git;
mod manage;
mod naming;
#[cfg(test)]
mod test_support;
mod types;

pub use create::create_worktree;
pub(crate) use git::git as run_git;
pub use manage::{remove_worktree, worktree_status};
pub use naming::{BRANCH_PREFIX, slug};
pub use types::{WorkspaceFolder, WorkspaceFolderStatus};
