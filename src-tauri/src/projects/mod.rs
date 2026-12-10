//! Project folders the user has opened. This is the security boundary for disk access: commands that
//! take a file path must check it is inside a registered project (see `ProjectRegistry::contains`).
//! The registry itself is in memory; the app restores it from its saved state at startup (`persistence.rs`).

mod clone;
mod inspect;
mod registry;

pub use clone::{clone_repository, folder_name_for, validate_url};
pub use inspect::{LocalProject, folder_name, inspect_folder, non_empty_output};
pub use registry::ProjectRegistry;
