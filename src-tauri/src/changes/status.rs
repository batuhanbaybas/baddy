//! The files that differ between `HEAD` and the working tree, with line counts.

use std::path::Path;

use git2::{Delta, DiffFindOptions, DiffOptions, Patch};

use super::repository::{head_tree, open_repository};
use super::types::{ChangeStatus, FileChange, ProjectChanges};
use crate::error::AppResult;
use crate::files::to_slash_path;

/// Every file that differs between `HEAD` and the working tree (staged or not, and untracked files
/// that are not ignored), with line counts. Renames are detected. Sorted by path.
pub fn changed_files(root: &Path) -> AppResult<ProjectChanges> {
    let Some(repository) = open_repository(root)? else {
        return Ok(ProjectChanges {
            is_git_repo: false,
            files: Vec::new(),
        });
    };
    let tree = head_tree(&repository)?;
    let mut options = DiffOptions::new();
    options
        .include_untracked(true)
        .recurse_untracked_dirs(true)
        .show_untracked_content(true);
    let mut diff = repository.diff_tree_to_workdir_with_index(tree.as_ref(), Some(&mut options))?;
    diff.find_similar(Some(
        DiffFindOptions::new().renames(true).for_untracked(true),
    ))?;

    let mut files = Vec::new();
    for (index, delta) in diff.deltas().enumerate() {
        let status = match delta.status() {
            Delta::Added | Delta::Untracked | Delta::Copied => ChangeStatus::Added,
            Delta::Modified | Delta::Typechange => ChangeStatus::Modified,
            Delta::Deleted => ChangeStatus::Deleted,
            Delta::Renamed => ChangeStatus::Renamed,
            _ => continue,
        };
        let new_path = delta.new_file().path();
        let old_path = delta.old_file().path();
        let Some(path) = new_path.or(old_path) else {
            continue;
        };
        let patch = Patch::from_diff(&diff, index)?;
        let is_binary = delta.flags().is_binary() || patch.is_none();
        let (additions, deletions) = match &patch {
            Some(patch) if !is_binary => {
                let (_, additions, deletions) = patch.line_stats()?;
                (additions, deletions)
            }
            _ => (0, 0),
        };
        files.push(FileChange {
            path: to_slash_path(path),
            old_path: (status == ChangeStatus::Renamed)
                .then(|| old_path.map(to_slash_path))
                .flatten(),
            status,
            additions,
            deletions,
            is_binary,
        });
    }
    files.sort_by(|a, b| a.path.cmp(&b.path));
    Ok(ProjectChanges {
        is_git_repo: true,
        files,
    })
}

#[cfg(test)]
mod tests {
    use std::fs;

    use super::super::base::base_file;
    use super::super::test_support::{git, repository};
    use super::super::types::BaseFile;
    use super::*;

    fn change<'a>(changes: &'a ProjectChanges, path: &str) -> &'a FileChange {
        changes
            .files
            .iter()
            .find(|file| file.path == path)
            .unwrap_or_else(|| panic!("{path} not in {:?}", changes.files))
    }

    #[test]
    fn lists_added_modified_deleted_and_renamed_files_with_counts() {
        let (_dir, root) = repository();
        fs::write(root.join("edit.txt"), "one\n2\nthree\nfour\n").unwrap();
        fs::remove_file(root.join("remove.txt")).unwrap();
        fs::create_dir(root.join("src")).unwrap();
        fs::write(root.join("src/new.ts"), "export {};\n").unwrap();
        fs::write(root.join("ignored.log"), "noise\n").unwrap();
        fs::rename(root.join("move-me.txt"), root.join("moved.txt")).unwrap();

        let changes = changed_files(&root).unwrap();
        assert!(changes.is_git_repo);
        let paths: Vec<_> = changes
            .files
            .iter()
            .map(|file| file.path.as_str())
            .collect();
        assert_eq!(paths, ["edit.txt", "moved.txt", "remove.txt", "src/new.ts"]);

        let edited = change(&changes, "edit.txt");
        assert_eq!(
            (edited.status, edited.additions, edited.deletions),
            (ChangeStatus::Modified, 2, 1)
        );
        assert_eq!(change(&changes, "remove.txt").status, ChangeStatus::Deleted);
        let added = change(&changes, "src/new.ts");
        assert_eq!((added.status, added.additions), (ChangeStatus::Added, 1));
        let moved = change(&changes, "moved.txt");
        assert_eq!(moved.status, ChangeStatus::Renamed);
        assert_eq!(moved.old_path.as_deref(), Some("move-me.txt"));
    }

    #[test]
    fn reports_an_unchanged_repository_and_a_plain_folder() {
        let (_dir, root) = repository();
        assert_eq!(changed_files(&root).unwrap().files, []);

        let plain = tempfile::tempdir().unwrap();
        let changes = changed_files(&plain.path().canonicalize().unwrap()).unwrap();
        assert!(!changes.is_git_repo);
    }

    #[test]
    fn treats_every_file_as_added_before_the_first_commit() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().canonicalize().unwrap();
        git(&root, &["init", "-q"]);
        fs::write(root.join("a.txt"), "x\n").unwrap();
        let changes = changed_files(&root).unwrap();
        assert_eq!(change(&changes, "a.txt").status, ChangeStatus::Added);
        assert_eq!(
            base_file(&root, "a.txt").unwrap(),
            BaseFile::Text {
                text: String::new()
            }
        );
    }
}
