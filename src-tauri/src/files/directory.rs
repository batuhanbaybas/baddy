//! Folder listings for the file tree.

use std::cmp::Ordering;
use std::fs;
use std::path::Path;

use serde::Serialize;

use super::ignored::GitIgnore;
use super::paths::{resolve_inside, to_slash_path};
use crate::error::{AppError, AppResult};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum EntryKind {
    File,
    Directory,
}

/// One entry of a folder listing (`DirectoryEntry` in src/shared/types/files.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DirectoryEntry {
    pub name: String,
    /// Path relative to the project root, `/`-separated (e.g. `src/app/main.tsx`).
    pub path: String,
    pub kind: EntryKind,
    /// Git leaves this entry out (ignored, or `.git` itself).
    pub ignored: bool,
}

/// The direct children of `relative_dir` inside the project at `root` (canonical): folders first, then
/// files, each sorted by name. Nothing is left out: dotfiles, entries ignored by git (`.env`, build output,
/// dependencies) and the `.git` folder are listed too. Folders are read one level at a time, so large ones cost
/// nothing until they are opened.
pub fn list_directory(root: &Path, relative_dir: &str) -> AppResult<Vec<DirectoryEntry>> {
    let dir = resolve_inside(root, relative_dir)?;
    if !dir.is_dir() {
        return Err(AppError::InvalidPath(relative_dir.to_owned()));
    }

    let ignore = GitIgnore::open(root);
    let mut entries = Vec::new();
    for entry in fs::read_dir(&dir)? {
        let entry = entry?;
        // Symlinks are not followed: a linked folder shows as a file and is never opened as a folder.
        let kind = if entry.file_type()?.is_dir() {
            EntryKind::Directory
        } else {
            EntryKind::File
        };
        let path = entry.path();
        let path = path
            .strip_prefix(root)
            .map_err(|error| AppError::Internal(error.to_string()))?;
        let path = to_slash_path(path);
        entries.push(DirectoryEntry {
            name: entry.file_name().to_string_lossy().into_owned(),
            ignored: ignore.is_ignored(&path, kind == EntryKind::Directory),
            path,
            kind,
        });
    }
    entries.sort_by(compare_entries);
    Ok(entries)
}

fn compare_entries(a: &DirectoryEntry, b: &DirectoryEntry) -> Ordering {
    let rank = |entry: &DirectoryEntry| match entry.kind {
        EntryKind::Directory => 0,
        EntryKind::File => 1,
    };
    rank(a)
        .cmp(&rank(b))
        .then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase()))
        .then_with(|| a.name.cmp(&b.name))
}

#[cfg(test)]
mod tests {
    use super::super::test_support::project;
    use super::*;

    fn names(entries: &[DirectoryEntry]) -> Vec<&str> {
        entries.iter().map(|entry| entry.name.as_str()).collect()
    }

    #[test]
    fn lists_folders_first_including_hidden_and_ignored_entries() {
        let (_dir, root) = project();
        fs::write(root.join(".env"), "").unwrap();
        fs::write(root.join(".gitignore"), "node_modules/\n.env\n").unwrap();
        let entries = list_directory(&root, "").unwrap();
        assert_eq!(
            names(&entries),
            [
                ".git",
                "node_modules",
                "src",
                ".env",
                ".env.example",
                ".gitignore",
                "b.txt",
                "README.md"
            ]
        );
        assert_eq!(entries[0].kind, EntryKind::Directory);
        assert_eq!(entries[3].kind, EntryKind::File);
    }

    #[test]
    fn lists_a_subfolder_with_root_relative_paths() {
        let (_dir, root) = project();
        let entries = list_directory(&root, "src/app").unwrap();
        assert_eq!(
            entries,
            [DirectoryEntry {
                name: "main.tsx".into(),
                path: "src/app/main.tsx".into(),
                kind: EntryKind::File,
                ignored: false,
            }]
        );
    }

    #[test]
    fn rejects_paths_that_leave_the_project() {
        let (_dir, root) = project();
        for path in ["..", "src/../..", "/etc"] {
            let error = list_directory(&root, path).unwrap_err();
            assert_eq!(error.kind(), "outsideWorkspace", "{path}");
        }
    }

    #[cfg(unix)]
    #[test]
    fn rejects_symlinks_that_point_outside() {
        let (_dir, root) = project();
        let outside = tempfile::tempdir().unwrap();
        std::os::unix::fs::symlink(outside.path(), root.join("escape")).unwrap();
        assert_eq!(
            list_directory(&root, "escape").unwrap_err().kind(),
            "outsideWorkspace"
        );
        let entries = list_directory(&root, "").unwrap();
        let link = entries.iter().find(|entry| entry.name == "escape").unwrap();
        assert_eq!(link.kind, EntryKind::File);
    }

    #[test]
    fn rejects_a_file_as_folder() {
        let (_dir, root) = project();
        assert_eq!(
            list_directory(&root, "README.md").unwrap_err().kind(),
            "invalidPath"
        );
    }
}
