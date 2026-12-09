//! A small git repository the changes tests share.

use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

pub(super) fn git(dir: &Path, args: &[&str]) {
    let status = Command::new("git")
        .arg("-C")
        .arg(dir)
        .args(["-c", "user.name=Test", "-c", "user.email=test@example.com"])
        .args(args)
        .status()
        .unwrap();
    assert!(status.success(), "git {args:?}");
}

/// A repository with one commit: `keep.txt`, `edit.txt`, `remove.txt`, `move-me.txt`.
pub(super) fn repository() -> (tempfile::TempDir, PathBuf) {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path().canonicalize().unwrap();
    git(&root, &["init", "-q"]);
    fs::write(root.join("keep.txt"), "same\n").unwrap();
    fs::write(root.join("edit.txt"), "one\ntwo\nthree\n").unwrap();
    fs::write(root.join("remove.txt"), "bye\n").unwrap();
    fs::write(
        root.join("move-me.txt"),
        "a long enough text\nso rename detection\nhas something to match\n",
    )
    .unwrap();
    fs::write(root.join(".gitignore"), "ignored.log\n").unwrap();
    git(&root, &["add", "."]);
    git(&root, &["commit", "-q", "-m", "init"]);
    (dir, root)
}
