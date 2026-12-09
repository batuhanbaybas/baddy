//! A git repository with one commit, and an empty folder for worktrees.

use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

pub(super) fn run(dir: &Path, args: &[&str]) {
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
pub(super) fn repository() -> (tempfile::TempDir, PathBuf, PathBuf) {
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
