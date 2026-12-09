//! Running the user's own `git` (not libgit2), so hooks, LFS filters and config apply as in a terminal.

use std::path::{Path, PathBuf};
use std::process::Command;

use crate::error::{AppError, AppResult};
use crate::executables::{find_executable, search_dirs};

fn git_program() -> PathBuf {
    find_executable("git", &search_dirs()).unwrap_or_else(|| PathBuf::from("git"))
}

/// Runs `git -C <dir> <args>` and returns its trimmed stdout; a failure carries git's own message.
pub(super) fn git(dir: &Path, args: &[&str]) -> AppResult<String> {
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

pub(super) fn branch_exists(repo: &Path, branch: &str) -> bool {
    git(
        repo,
        &[
            "show-ref",
            "--verify",
            "--quiet",
            &format!("refs/heads/{branch}"),
        ],
    )
    .is_ok()
}
