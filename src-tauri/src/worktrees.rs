//! Each workspace of a git project works in its own git worktree: a separate folder on its own branch
//! (`baddy/<name>`), created from the project's current commit. Switching workspaces then never touches
//! files on disk, and agents in different workspaces never edit the same folder.
//!
//! These are the only git operations that write. They run the user's own `git` (not libgit2), so their
//! hooks, LFS filters and config apply exactly as in a terminal. Reading stays in `changes.rs` (git2).

use std::path::{Path, PathBuf};
use std::process::Command;

use serde::{Deserialize, Serialize};

use crate::error::{AppError, AppResult};
use crate::executables::{find_executable, search_dirs};
use crate::projects::folder_name;

/// Prefix of every branch baddy creates, so they are easy to recognize in `git branch`.
pub const BRANCH_PREFIX: &str = "baddy/";

/// A workspace's own folder (`WorkspaceFolder` in src/shared/types/project.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceFolder {
    /// Absolute, canonical path of the worktree.
    pub path: String,
    /// The branch checked out in it, e.g. `baddy/lisbon`.
    pub branch: String,
    /// The branch it was created from, if the project was on one (not on a detached HEAD).
    pub base_branch: Option<String>,
}

/// What would be lost by removing a workspace folder.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceFolderStatus {
    /// Whether the folder still exists.
    pub exists: bool,
    /// Files with uncommitted changes (including new, untracked files).
    pub uncommitted_files: usize,
}

/// A folder and branch name made from a workspace name: lowercase ASCII letters, digits and single
/// dashes, at most 40 characters; `workspace` when nothing usable is left.
pub fn slug(name: &str) -> String {
    let mut slug = String::new();
    for character in name.chars().flat_map(char::to_lowercase) {
        let ascii = match character {
            'a'..='z' | '0'..='9' => Some(character),
            'à' | 'á' | 'â' | 'ã' | 'ä' | 'å' => Some('a'),
            'ç' => Some('c'),
            'è' | 'é' | 'ê' | 'ë' => Some('e'),
            'ğ' => Some('g'),
            'ı' | 'ì' | 'í' | 'î' | 'ï' => Some('i'),
            'ñ' => Some('n'),
            'ò' | 'ó' | 'ô' | 'õ' | 'ö' | 'ø' => Some('o'),
            'ş' => Some('s'),
            'ù' | 'ú' | 'û' | 'ü' => Some('u'),
            _ => None,
        };
        match ascii {
            Some(letter) => slug.push(letter),
            None if !slug.is_empty() && !slug.ends_with('-') => slug.push('-'),
            None => {}
        }
        if slug.len() >= 40 {
            break;
        }
    }
    let slug = slug.trim_end_matches('-');
    if slug.is_empty() {
        "workspace".to_owned()
    } else {
        slug.to_owned()
    }
}

/// The `n`-th candidate name: `lisbon`, `lisbon-2`, `lisbon-3`…
fn candidate(base: &str, n: usize) -> String {
    if n == 1 {
        base.to_owned()
    } else {
        format!("{base}-{n}")
    }
}

fn git_program() -> PathBuf {
    find_executable("git", &search_dirs()).unwrap_or_else(|| PathBuf::from("git"))
}

/// Runs `git -C <dir> <args>` and returns its trimmed stdout; a failure carries git's own message.
fn git(dir: &Path, args: &[&str]) -> AppResult<String> {
    let output = Command::new(git_program())
        .arg("-C")
        .arg(dir)
        .args(args)
        .output()
        .map_err(|error| AppError::Git(format!("could not run git: {error}")))?;
    if output.status.success() {
        Ok(String::from_utf8_lossy(&output.stdout).trim().to_owned())
    } else {
        let message = String::from_utf8_lossy(&output.stderr).trim().to_owned();
        Err(AppError::Git(if message.is_empty() {
            format!("git {} failed", args.first().copied().unwrap_or_default())
        } else {
            message
        }))
    }
}

fn branch_exists(repo: &Path, branch: &str) -> bool {
    git(
        repo,
        &["show-ref", "--verify", "--quiet", &format!("refs/heads/{branch}")],
    )
    .is_ok()
}

/// Creates a worktree for a new workspace under `<worktrees_dir>/<project>/<name>` on a new branch
/// `baddy/<name>`, starting at the project's current commit. The project's own folder is not touched.
pub fn create_worktree(
    project_root: &Path,
    worktrees_dir: &Path,
    workspace_name: &str,
) -> AppResult<WorkspaceFolder> {
    if git(project_root, &["rev-parse", "--verify", "--quiet", "HEAD"]).is_err() {
        return Err(AppError::InvalidInput(
            "the project has no commits yet; make a first commit, then create the workspace".into(),
        ));
    }
    let parent = worktrees_dir.join(slug(&folder_name(project_root)));
    std::fs::create_dir_all(&parent)?;

    let base = slug(workspace_name);
    let (path, branch) = (1..)
        .map(|n| {
            let name = candidate(&base, n);
            (parent.join(&name), format!("{BRANCH_PREFIX}{name}"))
        })
        .find(|(path, branch)| !path.exists() && !branch_exists(project_root, branch))
        .ok_or_else(|| AppError::Internal("no free workspace name".into()))?;

    let base_branch = git(project_root, &["branch", "--show-current"])
        .ok()
        .filter(|name| !name.is_empty());
    let path_text = path.to_string_lossy();
    git(
        project_root,
        &["worktree", "add", "--quiet", "-b", &branch, &path_text, "HEAD"],
    )?;

    Ok(WorkspaceFolder {
        path: path.canonicalize()?.display().to_string(),
        branch,
        base_branch,
    })
}

/// The worktree folders of a repository, except its main folder (canonical paths).
fn linked_worktrees(project_root: &Path) -> AppResult<Vec<PathBuf>> {
    let list = git(project_root, &["worktree", "list", "--porcelain"])?;
    let main = project_root.canonicalize()?;
    Ok(list
        .lines()
        .filter_map(|line| line.strip_prefix("worktree "))
        .map(|path| Path::new(path).canonicalize().unwrap_or_else(|_| PathBuf::from(path)))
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
    git(project_root, &args).map_err(|error| match error {
        AppError::Git(message) if !discard_changes => AppError::Conflict(message),
        other => other,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    fn run(dir: &Path, args: &[&str]) {
        let status = Command::new("git")
            .arg("-C")
            .arg(dir)
            .args(["-c", "user.name=Test", "-c", "user.email=test@example.com"])
            .args(args)
            .status()
            .unwrap();
        assert!(status.success(), "git {args:?}");
    }

    /// A repository on `main` with one commit, and an empty folder for worktrees.
    fn repository() -> (tempfile::TempDir, PathBuf, PathBuf) {
        let dir = tempfile::tempdir().unwrap();
        let base = dir.path().canonicalize().unwrap();
        let root = base.join("landing-page");
        fs::create_dir(&root).unwrap();
        run(&root, &["init", "-q", "--initial-branch", "main"]);
        fs::write(root.join("index.html"), "<h1>hi</h1>\n").unwrap();
        run(&root, &["add", "."]);
        run(&root, &["commit", "-q", "-m", "init"]);
        (dir, root, base.join("worktrees"))
    }

    #[test]
    fn slugs_are_safe_folder_and_branch_names() {
        assert_eq!(slug("Lisbon"), "lisbon");
        assert_eq!(slug("  Fix the   login page! "), "fix-the-login-page");
        assert_eq!(slug("Çalışma ağacı"), "calisma-agaci");
        assert_eq!(slug("../../etc"), "etc");
        assert_eq!(slug("???"), "workspace");
        assert!(slug(&"a".repeat(100)).len() <= 40);
    }

    #[test]
    fn creates_a_worktree_on_a_new_branch_from_the_current_commit() {
        let (_dir, root, worktrees) = repository();
        let folder = create_worktree(&root, &worktrees, "Lisbon").unwrap();

        assert_eq!(folder.branch, "baddy/lisbon");
        assert_eq!(folder.base_branch.as_deref(), Some("main"));
        let path = PathBuf::from(&folder.path);
        assert_eq!(path, worktrees.join("landing-page/lisbon").canonicalize().unwrap());
        assert_eq!(fs::read_to_string(path.join("index.html")).unwrap(), "<h1>hi</h1>\n");
        assert_eq!(git(&path, &["branch", "--show-current"]).unwrap(), "baddy/lisbon");
        // The project's own folder stays on its branch.
        assert_eq!(git(&root, &["branch", "--show-current"]).unwrap(), "main");
    }

    #[test]
    fn a_taken_name_gets_a_number() {
        let (_dir, root, worktrees) = repository();
        create_worktree(&root, &worktrees, "lisbon").unwrap();
        let second = create_worktree(&root, &worktrees, "lisbon").unwrap();
        assert_eq!(second.branch, "baddy/lisbon-2");
        assert!(second.path.ends_with("lisbon-2"));
    }

    #[test]
    fn a_project_without_commits_is_refused() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().canonicalize().unwrap();
        run(&root, &["init", "-q"]);
        let error = create_worktree(&root, &root.join("worktrees"), "lisbon").unwrap_err();
        assert_eq!(error.kind(), "invalidInput");
    }

    #[test]
    fn counts_uncommitted_files_and_refuses_to_lose_them() {
        let (_dir, root, worktrees) = repository();
        let folder = PathBuf::from(create_worktree(&root, &worktrees, "lisbon").unwrap().path);
        assert_eq!(worktree_status(&root, &folder).unwrap().uncommitted_files, 0);

        fs::write(folder.join("index.html"), "<h1>changed</h1>\n").unwrap();
        fs::write(folder.join("new.txt"), "new\n").unwrap();
        assert_eq!(worktree_status(&root, &folder).unwrap().uncommitted_files, 2);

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
        assert_eq!(remove_worktree(&root, &other, true).unwrap_err().kind(), "outsideWorkspace");
        assert_eq!(remove_worktree(&root, &root, true).unwrap_err().kind(), "outsideWorkspace");
        assert!(other.exists());
    }
}
