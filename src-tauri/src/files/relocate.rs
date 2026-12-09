//! Moving a file or folder into another folder of the same project, from an explicit action of the user.

use std::fs;
use std::path::{Path, PathBuf};

use super::paths::{ensure_plain_relative, resolve_inside, to_slash_path};
use crate::error::{AppError, AppResult};

/// The entry itself, not what a symlink points to: its parent is resolved inside the project, the name
/// is kept as is. The project root is not an entry.
pub(super) fn resolve_entry(root: &Path, relative: &str) -> AppResult<PathBuf> {
    ensure_plain_relative(relative)?;
    let path = Path::new(relative);
    let name = path
        .file_name()
        .ok_or_else(|| AppError::InvalidPath(relative.to_owned()))?;
    let parent = resolve_inside(root, &to_slash_path(path.parent().unwrap_or(Path::new(""))))?;
    let entry = parent.join(name);
    entry
        .symlink_metadata()
        .map_err(|_| AppError::NotFound(relative.to_owned()))?;
    Ok(entry)
}

/// Moves the file or folder `from` into the folder `to_dir` (empty for the project root), keeping its
/// name, and returns its new project-relative path. Never replaces anything (`conflict`) and never moves
/// a folder into itself.
pub fn move_entry(root: &Path, from: &str, to_dir: &str) -> AppResult<String> {
    let source = resolve_entry(root, from)?;
    let target_dir = resolve_inside(root, to_dir)?;
    if !target_dir.is_dir() {
        return Err(AppError::InvalidPath(to_dir.to_owned()));
    }
    if target_dir.starts_with(&source) {
        return Err(AppError::InvalidInput(
            "a folder cannot be moved into itself".into(),
        ));
    }
    let name = source
        .file_name()
        .ok_or_else(|| AppError::InvalidPath(from.to_owned()))?;
    let target = target_dir.join(name);
    if target == source {
        return Ok(from.to_owned());
    }
    if target.symlink_metadata().is_ok() {
        return Err(AppError::Conflict(name.to_string_lossy().into_owned()));
    }
    fs::rename(&source, &target)?;
    Ok(to_slash_path(target.strip_prefix(root).unwrap_or(&target)))
}

#[cfg(test)]
mod tests {
    use super::super::test_support::project;
    use super::*;

    fn tree() -> (tempfile::TempDir, PathBuf) {
        let (dir, root) = project();
        fs::create_dir_all(root.join("a/inner")).unwrap();
        fs::create_dir(root.join("b")).unwrap();
        fs::write(root.join("a/file.txt"), "x").unwrap();
        (dir, root)
    }

    #[test]
    fn moves_files_and_folders_into_another_folder_and_to_the_root() {
        let (_dir, root) = tree();
        assert_eq!(move_entry(&root, "a/file.txt", "b").unwrap(), "b/file.txt");
        assert!(root.join("b/file.txt").is_file() && !root.join("a/file.txt").exists());
        assert_eq!(move_entry(&root, "a/inner", "b").unwrap(), "b/inner");
        assert_eq!(move_entry(&root, "b/file.txt", "").unwrap(), "file.txt");
    }

    #[test]
    fn moving_into_the_same_folder_changes_nothing() {
        let (_dir, root) = tree();
        assert_eq!(move_entry(&root, "a/file.txt", "a").unwrap(), "a/file.txt");
        assert!(root.join("a/file.txt").is_file());
    }

    #[test]
    fn never_replaces_an_entry_or_moves_a_folder_into_itself() {
        let (_dir, root) = tree();
        fs::write(root.join("b/file.txt"), "other").unwrap();
        assert_eq!(
            move_entry(&root, "a/file.txt", "b").unwrap_err().kind(),
            "conflict"
        );
        assert_eq!(
            fs::read_to_string(root.join("b/file.txt")).unwrap(),
            "other"
        );
        assert_eq!(
            move_entry(&root, "a", "a/inner").unwrap_err().kind(),
            "invalidInput"
        );
        assert_eq!(
            move_entry(&root, "a", "a").unwrap_err().kind(),
            "invalidInput"
        );
    }

    #[test]
    fn refuses_the_root_outside_paths_missing_entries_and_files_as_targets() {
        let (_dir, root) = tree();
        assert_eq!(
            move_entry(&root, "", "b").unwrap_err().kind(),
            "invalidPath"
        );
        assert_eq!(
            move_entry(&root, "../x", "b").unwrap_err().kind(),
            "outsideWorkspace"
        );
        assert_eq!(
            move_entry(&root, "a/file.txt", "..").unwrap_err().kind(),
            "outsideWorkspace"
        );
        assert_eq!(
            move_entry(&root, "nope", "b").unwrap_err().kind(),
            "notFound"
        );
        assert_eq!(
            move_entry(&root, "a/inner", "a/file.txt")
                .unwrap_err()
                .kind(),
            "invalidPath"
        );
    }

    #[cfg(unix)]
    #[test]
    fn moves_a_symlink_itself_not_what_it_points_to() {
        let (_dir, root) = tree();
        std::os::unix::fs::symlink("a/file.txt", root.join("link")).unwrap();
        assert_eq!(move_entry(&root, "link", "b").unwrap(), "b/link");
        assert!(root.join("b/link").symlink_metadata().unwrap().is_symlink());
        assert!(root.join("a/file.txt").is_file());
    }
}
