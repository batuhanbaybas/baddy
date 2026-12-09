//! Reading a project's folder structure (file tree) and file contents (viewer). Every path the frontend sends is relative to
//! a registered project root and is resolved and checked to stay inside it (see `resolve_inside`).

mod directory;
mod paths;
mod read;
#[cfg(test)]
mod test_support;
mod version;
mod write;

pub use directory::{DirectoryEntry, list_directory};
pub use paths::{ensure_plain_relative, resolve_inside, to_slash_path};
pub use read::{FileContent, MAX_VIEWABLE_FILE_BYTES, is_probably_binary, read_file};
pub use version::content_version;
pub use write::write_text_file;
