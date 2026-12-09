//! A small project folder the file tests share.

use std::fs;
use std::path::PathBuf;

pub(super) fn project() -> (tempfile::TempDir, PathBuf) {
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
