//! Inspecting and removing a workspace's worktree, never touching a folder that is not one of the project's own.

use std::path::{Path, PathBuf};

use super::git::git;
use super::types::WorkspaceFolderStatus;
use crate::error::{AppError, AppResult};

/// The worktree folders of a repository, except its main folder (canonical paths).
fn linked_worktrees(project_root: &Path) -> AppResult<Vec<PathBuf>> {
    let list = git(project_root, &["worktree", "list", "--porcelain"])?;
    let main = project_root.canonicalize()?;
    Ok(list
        .lines()
        .filter_map(|line| line.strip_prefix("worktree "))
        .map(|path| {
            Path::new(path)
                .canonicalize()
                .unwrap_or_else(|_| PathBuf::from(path))
        })
        .filter(|path| *path != main)
        .collect())
}

/// Refuses any folder that is not one of the project's own linked worktrees, so a command can never be
/// pointed at another folder (or the project itself) to delete it.
fn require_worktree_of(project_root: &Path, folder: &Path) -> AppResult<PathBuf> {
    let folder = folder
        .canonicalize()
        .unwrap_or_else(|_| folder.to_path_buf());
    if linked_worktrees(project_root)?.contains(&folder) {
        Ok(folder)
    } else {
        Err(AppError::OutsideWorkspace(folder.display().to_string()))
    }
}

/// Whether removing the folder would lose uncommitted work.
pub fn worktree_status(project_root: &Path, folder: &Path) -> AppResult<WorkspaceFolderStatus> {
    if !folder.exists() {
        return Ok(WorkspaceFolderStatus {
            exists: false,
            uncommitted_files: 0,
        });
    }
    let folder = require_worktree_of(project_root, folder)?;
    let status = git(&folder, &["status", "--porcelain"])?;
    Ok(WorkspaceFolderStatus {
        exists: true,
        uncommitted_files: status.lines().filter(|line| !line.is_empty()).count(),
    })
}

/// Removes a workspace's worktree folder; its branch is kept, so committed work stays in the repository.
/// Without `discard_changes` git refuses (`conflict`) when the folder has uncommitted changes.
/// A folder that is already gone is only pruned from git's list.
pub fn remove_worktree(project_root: &Path, folder: &Path, discard_changes: bool) -> AppResult<()> {
    if !folder.exists() {
        git(project_root, &["worktree", "prune"])?;
        return Ok(());
    }
    let folder = require_worktree_of(project_root, folder)?;
    let folder_text = folder.to_string_lossy();
    let mut args = vec!["worktree", "remove"];
    if discard_changes {
        args.push("--force");
    }
    args.push(&folder_text);
    git(project_root, &args)
        .map(drop)
        .map_err(|error| match error {
            AppError::Git(message) if !discard_changes => AppError::Conflict(message),
            other => other,
        })
}

#[cfg(test)]
mod tests {
    use std::fs;

    use super::super::create::create_worktree;
    use super::super::git::branch_exists;
    use super::super::test_support::repository;
    use super::*;

    #[test]
    fn counts_uncommitted_files_and_refuses_to_lose_them() {
        let (_dir, root, worktrees) = repository();
        let folder = PathBuf::from(create_worktree(&root, &worktrees, "lisbon").unwrap().path);
        assert_eq!(
            worktree_status(&root, &folder).unwrap().uncommitted_files,
            0
        );

        fs::write(folder.join("index.html"), "<h1>changed</h1>\n").unwrap();
        fs::write(folder.join("new.txt"), "new\n").unwrap();
        assert_eq!(
            worktree_status(&root, &folder).unwrap().uncommitted_files,
            2
        );

        let error = remove_worktree(&root, &folder, false).unwrap_err();
        assert_eq!(error.kind(), "conflict");
        assert!(folder.exists());

        remove_worktree(&root, &folder, true).unwrap();
        assert!(!folder.exists());
        // The branch is kept.
        assert!(branch_exists(&root, "baddy/lisbon"));
    }

    #[test]
    fn removes_a_clean_worktree() {
        let (_dir, root, worktrees) = repository();
        let folder = PathBuf::from(create_worktree(&root, &worktrees, "lisbon").unwrap().path);
        remove_worktree(&root, &folder, false).unwrap();
        assert!(!folder.exists());
        assert_eq!(linked_worktrees(&root).unwrap(), Vec::<PathBuf>::new());
    }

    #[test]
    fn a_folder_that_is_already_gone_is_pruned() {
        let (_dir, root, worktrees) = repository();
        let folder = PathBuf::from(create_worktree(&root, &worktrees, "lisbon").unwrap().path);
        fs::remove_dir_all(&folder).unwrap();
        assert!(!worktree_status(&root, &folder).unwrap().exists);
        remove_worktree(&root, &folder, false).unwrap();
        assert_eq!(linked_worktrees(&root).unwrap(), Vec::<PathBuf>::new());
    }

    #[test]
    fn never_removes_a_folder_that_is_not_one_of_the_projects_worktrees() {
        let (dir, root, _worktrees) = repository();
        let other = dir.path().join("other");
        fs::create_dir(&other).unwrap();
        assert_eq!(
            remove_worktree(&root, &other, true).unwrap_err().kind(),
            "outsideWorkspace"
        );
        assert_eq!(
            remove_worktree(&root, &root, true).unwrap_err().kind(),
            "outsideWorkspace"
        );
        assert!(other.exists());
    }
}
