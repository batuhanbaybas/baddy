//! Reading a project's folder structure (file tree) and file contents (viewer). Every path the frontend sends is relative to
//! a registered project root and is resolved and checked to stay inside it (see `resolve_inside`).

mod create;
mod directory;
mod duplicate;
mod ignored;
mod paths;
mod read;
mod relocate;
mod remove;
mod rename;
#[cfg(test)]
mod test_support;
mod version;
mod write;

pub use create::{create_file, create_folder};
pub use directory::{DirectoryEntry, list_directory};
pub use duplicate::duplicate_entry;
pub use ignored::GitIgnore;
pub use paths::{ensure_plain_relative, resolve_inside, to_slash_path};
pub use read::{FileContent, MAX_VIEWABLE_FILE_BYTES, is_probably_binary, read_file};
pub use relocate::move_entry;
pub use remove::trash_entry;
pub use rename::rename_entry;
pub use version::content_version;
pub use write::write_text_file;
