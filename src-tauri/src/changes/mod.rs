//! What changed in a project's working tree compared to its last commit (`HEAD`): the agent's
//! uncommitted work. Read-only, through `git2` (libgit2); never runs git commands that write.

mod base;
mod repository;
mod status;
#[cfg(test)]
mod test_support;
mod types;

pub use base::base_file;
pub use status::changed_files;
pub use types::{BaseFile, ChangeStatus, FileChange, ProjectChanges};
