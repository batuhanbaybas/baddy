//! A fingerprint of a file's bytes, so a save can tell that the file changed on disk meanwhile.

use std::hash::{DefaultHasher, Hash, Hasher};

/// A fingerprint of file bytes for change detection (not a security hash). Stable for the life of the
/// app, which is as long as a version handed to the frontend is used.
pub fn content_version(bytes: &[u8]) -> String {
    let mut hasher = DefaultHasher::new();
    bytes.hash(&mut hasher);
    format!("{:x}-{:016x}", bytes.len(), hasher.finish())
}
