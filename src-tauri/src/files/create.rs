//! Making a new, empty file or folder inside a project folder, from an explicit action of the user.

use std::fs::{self, OpenOptions};
use std::path::Path;

use super::paths::{resolve_inside, to_slash_path};
use crate::error::{AppError, AppResult};

/// A name for one new entry: not empty, not `.` or `..`, no path separators, no NUL.
pub(super) fn ensure_entry_name(name: &str) -> AppResult<()> {
    let valid = !name.trim().is_empty()
        && name != "."
        && name != ".."
        && !name.contains(['/', '\\', '\0'])
        && name.len() <= 255;
    if valid {
        Ok(())
    } else {
        Err(AppError::InvalidInput(format!("name {name:?}")))
    }
}

/// Creates `<parent_dir>/<name>` with `make` and returns its project-relative path. An existing entry of
/// that name (a file, a folder or a symlink) is never touched: `conflict`.
fn create_entry(
    root: &Path,
    parent_dir: &str,
    name: &str,
    make: fn(&Path) -> std::io::Result<()>,
) -> AppResult<String> {
    ensure_entry_name(name)?;
    let parent = resolve_inside(root, parent_dir)?;
    if !parent.is_dir() {
        return Err(AppError::InvalidPath(parent_dir.to_owned()));
    }
    let target = parent.join(name);
    make(&target).map_err(|error| {
        if error.kind() == std::io::ErrorKind::AlreadyExists {
            AppError::Conflict(name.to_owned())
        } else {
            error.into()
        }
    })?;
    Ok(to_slash_path(target.strip_prefix(root).unwrap_or(&target)))
}

/// A new empty file; fails with `conflict` when the name is taken.
pub fn create_file(root: &Path, parent_dir: &str, name: &str) -> AppResult<String> {
    create_entry(root, parent_dir, name, |path| {
        OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(path)
            .map(drop)
    })
}

/// A new empty folder; fails with `conflict` when the name is taken.
pub fn create_folder(root: &Path, parent_dir: &str, name: &str) -> AppResult<String> {
    create_entry(root, parent_dir, name, |path| fs::create_dir(path))
}

#[cfg(test)]
mod tests {
    use super::super::test_support::project;
    use super::*;

    #[test]
    fn creates_an_empty_file_and_a_folder_and_returns_their_paths() {
        let (_dir, root) = project();
        assert_eq!(create_file(&root, "", "new.txt").unwrap(), "new.txt");
        assert_eq!(fs::read_to_string(root.join("new.txt")).unwrap(), "");
        assert_eq!(create_folder(&root, "", "docs").unwrap(), "docs");
        assert_eq!(create_file(&root, "docs", "a.md").unwrap(), "docs/a.md");
        assert!(root.join("docs/a.md").is_file());
    }

    #[test]
    fn a_taken_name_is_a_conflict_and_nothing_is_overwritten() {
        let (_dir, root) = project();
        fs::write(root.join("keep.txt"), "mine").unwrap();
        assert_eq!(
            create_file(&root, "", "keep.txt").unwrap_err().kind(),
            "conflict"
        );
        assert_eq!(
            create_folder(&root, "", "keep.txt").unwrap_err().kind(),
            "conflict"
        );
        assert_eq!(fs::read_to_string(root.join("keep.txt")).unwrap(), "mine");
    }

    #[test]
    fn names_cannot_hold_paths_and_parents_must_be_project_folders() {
        let (_dir, root) = project();
        for name in ["", " ", ".", "..", "a/b", "a\\b", "../x"] {
            assert_eq!(
                create_file(&root, "", name).unwrap_err().kind(),
                "invalidInput",
                "{name:?}"
            );
        }
        assert_eq!(
            create_file(&root, "..", "x").unwrap_err().kind(),
            "outsideWorkspace"
        );
        assert_eq!(
            create_file(&root, "missing", "x").unwrap_err().kind(),
            "notFound"
        );
        fs::write(root.join("plain.txt"), "").unwrap();
        assert_eq!(
            create_file(&root, "plain.txt", "x").unwrap_err().kind(),
            "invalidPath"
        );
    }
}
