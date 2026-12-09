//! Deleting a file or folder of the project: it goes to the system Trash, so the user can always get it back.

use std::path::Path;

use super::relocate::resolve_entry;
use crate::error::{AppError, AppResult};

/// Moves the file or folder `relative_path` to the Trash (a symlink is trashed itself, not its target).
/// Called only after the user confirmed it. The project root is not an entry and is refused.
pub fn trash_entry(root: &Path, relative_path: &str) -> AppResult<()> {
    let entry = resolve_entry(root, relative_path)?;
    trash::delete(&entry)
        .map_err(|error| AppError::Internal(format!("could not move it to the Trash: {error}")))
}

#[cfg(test)]
mod tests {
    use std::fs;

    use super::super::test_support::project;
    use super::*;

    #[test]
    fn refuses_the_root_outside_paths_and_missing_entries() {
        let (_dir, root) = project();
        assert_eq!(trash_entry(&root, "").unwrap_err().kind(), "invalidPath");
        assert_eq!(
            trash_entry(&root, "../x").unwrap_err().kind(),
            "outsideWorkspace"
        );
        assert_eq!(
            trash_entry(&root, "/etc/hosts").unwrap_err().kind(),
            "outsideWorkspace"
        );
        assert_eq!(
            trash_entry(&root, "nope.txt").unwrap_err().kind(),
            "notFound"
        );
        assert!(root.join("README.md").exists());
    }

    /// Puts a real file into the user's Trash, so it is not part of the normal run:
    /// `cargo test trashes_a_file -- --ignored`.
    #[test]
    #[ignore = "moves a file into the real Trash"]
    fn trashes_a_file_and_a_folder() {
        let (_dir, root) = project();
        fs::create_dir_all(root.join("gone-dir/inner")).unwrap();
        fs::write(root.join("gone-dir/inner/a.txt"), "x").unwrap();
        trash_entry(&root, "gone-dir").unwrap();
        assert!(!root.join("gone-dir").exists());
        trash_entry(&root, "b.txt").unwrap();
        assert!(!root.join("b.txt").exists() && root.join("README.md").exists());
    }
}
