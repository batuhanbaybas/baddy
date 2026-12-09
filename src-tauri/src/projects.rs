//! Project folders the user has opened. This is the security boundary for disk access: commands that
//! take a file path must check it is inside a registered project (see `ProjectRegistry::contains`).
//! The registry itself is in memory; the app restores it from its saved state at startup (`persistence.rs`).

use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::Mutex;

use serde::{Deserialize, Serialize};

use crate::error::{AppError, AppResult};

/// A local folder picked as a project, as sent to the frontend (`LocalProject` in src/shared/types/project.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalProject {
    /// Absolute path of the project root (the repository root when the folder is inside a git repo).
    pub path: String,
    /// Default display name: the root folder's name.
    pub name: String,
    pub is_git_repo: bool,
    /// `origin` remote URL, if any.
    pub remote_url: Option<String>,
    /// Currently checked-out branch, if any (none on a detached HEAD).
    pub branch: Option<String>,
}

#[derive(Debug, Default)]
pub struct ProjectRegistry {
    roots: Mutex<HashSet<PathBuf>>,
}

impl ProjectRegistry {
    pub fn register(&self, root: PathBuf) -> AppResult<()> {
        self.lock()?.insert(root);
        Ok(())
    }

    /// Forgets a root (the project was removed in the UI); its folder can no longer be read.
    pub fn unregister(&self, root: &Path) -> AppResult<()> {
        self.lock()?.remove(root);
        Ok(())
    }

    /// Whether `root` is exactly a registered project root. Expects a canonical path.
    pub fn is_root(&self, root: &Path) -> AppResult<bool> {
        Ok(self.lock()?.contains(root))
    }

    /// Whether `path` is a registered root or inside one. Expects canonical (absolute, resolved) paths.
    pub fn contains(&self, path: &Path) -> AppResult<bool> {
        Ok(self.lock()?.iter().any(|root| path.starts_with(root)))
    }

    fn lock(&self) -> AppResult<std::sync::MutexGuard<'_, HashSet<PathBuf>>> {
        self.roots
            .lock()
            .map_err(|_| AppError::Internal("project registry lock poisoned".into()))
    }
}

/// Inspects a picked folder: resolves it, moves up to the git repository root if it is inside one,
/// and reads the name, `origin` remote and current branch.
pub fn inspect_folder(folder: &Path) -> AppResult<LocalProject> {
    let folder = folder.canonicalize()?;
    if !folder.is_dir() {
        return Err(AppError::InvalidPath(folder.display().to_string()));
    }

    let git_root = git_output(&folder, &["rev-parse", "--show-toplevel"]).map(PathBuf::from);
    let is_git_repo = git_root.is_some();
    let root = match git_root {
        Some(root) => root.canonicalize()?,
        None => folder,
    };
    let (remote_url, branch) = if is_git_repo {
        (
            git_output(&root, &["config", "--get", "remote.origin.url"]),
            git_output(&root, &["branch", "--show-current"]),
        )
    } else {
        (None, None)
    };

    Ok(LocalProject {
        name: folder_name(&root),
        path: root.display().to_string(),
        is_git_repo,
        remote_url,
        branch,
    })
}

/// The last path segment, or the whole path for a root like `/`.
pub fn folder_name(path: &Path) -> String {
    path.file_name().map_or_else(
        || path.display().to_string(),
        |name| name.to_string_lossy().into_owned(),
    )
}

/// Trimmed stdout of a successful command, or `None` when it failed or printed nothing.
pub fn non_empty_output(success: bool, stdout: &[u8]) -> Option<String> {
    if !success {
        return None;
    }
    let text = String::from_utf8_lossy(stdout).trim().to_owned();
    (!text.is_empty()).then_some(text)
}

/// Runs `git -C <dir> <args>`; `None` when git is missing, the folder is not a repo, or there is no output.
fn git_output(dir: &Path, args: &[&str]) -> Option<String> {
    let output = Command::new("git")
        .arg("-C")
        .arg(dir)
        .args(args)
        .output()
        .ok()?;
    non_empty_output(output.status.success(), &output.stdout)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn git(dir: &Path, args: &[&str]) {
        let status = Command::new("git")
            .arg("-C")
            .arg(dir)
            .args(args)
            .status()
            .unwrap();
        assert!(status.success(), "git {args:?} failed");
    }

    #[test]
    fn non_empty_output_trims_and_drops_empty_or_failed_output() {
        assert_eq!(non_empty_output(true, b"  main\n"), Some("main".into()));
        assert_eq!(non_empty_output(true, b" \n"), None);
        assert_eq!(non_empty_output(false, b"main"), None);
    }

    #[test]
    fn folder_name_uses_the_last_segment() {
        assert_eq!(
            folder_name(Path::new("/Users/me/landing-page")),
            "landing-page"
        );
        assert_eq!(folder_name(Path::new("/")), "/");
    }

    #[test]
    fn registry_contains_roots_and_their_descendants_only() {
        let registry = ProjectRegistry::default();
        registry.register(PathBuf::from("/work/app")).unwrap();
        assert!(registry.contains(Path::new("/work/app")).unwrap());
        assert!(
            registry
                .contains(Path::new("/work/app/src/main.rs"))
                .unwrap()
        );
        assert!(!registry.contains(Path::new("/work/application")).unwrap());
        assert!(!registry.contains(Path::new("/work")).unwrap());
    }

    #[test]
    fn registry_matches_exact_roots_and_forgets_them() {
        let registry = ProjectRegistry::default();
        registry.register(PathBuf::from("/work/app")).unwrap();
        assert!(registry.is_root(Path::new("/work/app")).unwrap());
        assert!(!registry.is_root(Path::new("/work/app/src")).unwrap());
        registry.unregister(Path::new("/work/app")).unwrap();
        assert!(!registry.is_root(Path::new("/work/app")).unwrap());
        assert!(!registry.contains(Path::new("/work/app/src")).unwrap());
    }

    #[test]
    fn inspects_a_plain_folder() {
        let dir = tempfile::tempdir().unwrap();
        let project = inspect_folder(dir.path()).unwrap();
        assert!(!project.is_git_repo);
        assert_eq!(project.remote_url, None);
        assert_eq!(project.branch, None);
        assert_eq!(
            project.path,
            dir.path().canonicalize().unwrap().display().to_string()
        );
    }

    #[test]
    fn inspects_a_git_repo_from_a_subfolder() {
        let dir = tempfile::tempdir().unwrap();
        let repo = dir.path().join("landing-page");
        std::fs::create_dir_all(repo.join("src")).unwrap();
        git(&repo, &["init", "--quiet", "--initial-branch", "main"]);
        git(
            &repo,
            &[
                "remote",
                "add",
                "origin",
                "https://github.com/acme/landing-page.git",
            ],
        );

        let project = inspect_folder(&repo.join("src")).unwrap();
        assert!(project.is_git_repo);
        assert_eq!(project.name, "landing-page");
        assert_eq!(
            project.path,
            repo.canonicalize().unwrap().display().to_string()
        );
        assert_eq!(
            project.remote_url.as_deref(),
            Some("https://github.com/acme/landing-page.git")
        );
        assert_eq!(project.branch.as_deref(), Some("main"));
    }

    #[test]
    fn rejects_a_missing_folder() {
        let dir = tempfile::tempdir().unwrap();
        assert_eq!(
            inspect_folder(&dir.path().join("nope")).unwrap_err().kind(),
            "io"
        );
    }
}
