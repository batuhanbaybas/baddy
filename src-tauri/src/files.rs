//! Reading a project's folder structure for the file tree. Every path the frontend sends is relative to
//! a registered project root and is resolved and checked to stay inside it (see `resolve_inside`).

use std::cmp::Ordering;
use std::path::{Component, Path, PathBuf};

use ignore::WalkBuilder;
use serde::Serialize;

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
}

/// Resolves `relative` (empty for the root) against `root` and checks the result stays inside it,
/// symlinks included. `root` must already be canonical.
pub fn resolve_inside(root: &Path, relative: &str) -> AppResult<PathBuf> {
    let relative_path = Path::new(relative);
    let is_plain = relative_path
        .components()
        .all(|component| matches!(component, Component::Normal(_) | Component::CurDir));
    if !is_plain {
        return Err(AppError::OutsideWorkspace(relative.to_owned()));
    }
    let resolved = root.join(relative_path).canonicalize()?;
    if !resolved.starts_with(root) {
        return Err(AppError::OutsideWorkspace(relative.to_owned()));
    }
    Ok(resolved)
}

/// The direct children of `relative_dir` inside the project at `root` (canonical): folders first, then
/// files, each sorted by name. Entries ignored by git (`.gitignore`, `.git/info/exclude`, the global
/// excludes file) and the `.git` folder are left out, so build output and dependencies do not flood the tree.
pub fn list_directory(root: &Path, relative_dir: &str) -> AppResult<Vec<DirectoryEntry>> {
    let dir = resolve_inside(root, relative_dir)?;
    if !dir.is_dir() {
        return Err(AppError::InvalidPath(relative_dir.to_owned()));
    }

    let walker = WalkBuilder::new(&dir)
        .max_depth(Some(1))
        // Dotfiles such as `.env.example` or `.github` are part of the project; only git decides.
        .hidden(false)
        .require_git(false)
        .filter_entry(|entry| entry.file_name() != ".git")
        .build();

    let mut entries = Vec::new();
    for result in walker {
        let entry = result.map_err(|error| AppError::Internal(error.to_string()))?;
        if entry.depth() == 0 {
            continue;
        }
        // Symlinks are not followed: a linked folder shows as a file and is never opened as a folder.
        let kind = match entry.file_type() {
            Some(file_type) if file_type.is_dir() => EntryKind::Directory,
            _ => EntryKind::File,
        };
        let path = entry
            .path()
            .strip_prefix(root)
            .map_err(|error| AppError::Internal(error.to_string()))?;
        entries.push(DirectoryEntry {
            name: entry.file_name().to_string_lossy().into_owned(),
            path: to_slash_path(path),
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

fn to_slash_path(path: &Path) -> String {
    path.components()
        .map(|component| component.as_os_str().to_string_lossy())
        .collect::<Vec<_>>()
        .join("/")
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    fn project() -> (tempfile::TempDir, PathBuf) {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().canonicalize().unwrap();
        fs::create_dir_all(root.join("src/app")).unwrap();
        fs::create_dir_all(root.join(".git")).unwrap();
        fs::create_dir_all(root.join("node_modules/pkg")).unwrap();
        fs::write(root.join("src/app/main.tsx"), "").unwrap();
        fs::write(root.join("README.md"), "").unwrap();
        fs::write(root.join("b.txt"), "").unwrap();
        fs::write(root.join(".env.example"), "").unwrap();
        fs::write(root.join(".gitignore"), "node_modules/\n").unwrap();
        (dir, root)
    }

    fn names(entries: &[DirectoryEntry]) -> Vec<&str> {
        entries.iter().map(|entry| entry.name.as_str()).collect()
    }

    #[test]
    fn lists_folders_first_and_skips_git_and_ignored_entries() {
        let (_dir, root) = project();
        let entries = list_directory(&root, "").unwrap();
        assert_eq!(
            names(&entries),
            ["src", ".env.example", ".gitignore", "b.txt", "README.md"]
        );
        assert_eq!(entries[0].kind, EntryKind::Directory);
        assert_eq!(entries[1].kind, EntryKind::File);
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
