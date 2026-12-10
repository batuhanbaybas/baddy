//! Discarding a file's changes (the user chose "Revert" and confirmed it). A file that exists in the last
//! commit gets its committed content back (in the working tree and the index); a copy of what is
//! discarded is kept in `.baddy/reverted/`. A file that is new since the last commit goes to the system
//! Trash, so it can be restored from there.

use std::fs;
use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

use crate::error::{AppError, AppResult};
use crate::files::{ensure_plain_relative, resolve_inside, trash_entry};
use crate::worktrees::run_git;

/// Discards the changes of these project-relative paths.
pub fn revert_files(root: &Path, paths: &[String]) -> AppResult<()> {
    for path in paths {
        ensure_plain_relative(path)?;
    }
    let stamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |elapsed| elapsed.as_secs());
    for path in paths {
        revert_one(root, path, stamp)?;
    }
    Ok(())
}

fn revert_one(root: &Path, path: &str, stamp: u64) -> AppResult<()> {
    let in_last_commit = run_git(root, &["cat-file", "-e", &format!("HEAD:{path}")]).is_ok();
    if in_last_commit {
        keep_copy(root, path, stamp)?;
        return run_git(
            root,
            &[
                "--literal-pathspecs",
                "restore",
                "--source=HEAD",
                "--staged",
                "--worktree",
                "--",
                path,
            ],
        )
        .map(|_| ());
    }
    // New since the last commit: take it out of the index, then the file itself to the Trash.
    run_git(
        root,
        &[
            "--literal-pathspecs",
            "rm",
            "--cached",
            "--ignore-unmatch",
            "-q",
            "--",
            path,
        ],
    )?;
    match trash_entry(root, path) {
        Err(AppError::NotFound(_)) => Ok(()),
        other => other,
    }
}

/// Copies the file as it is now to `.baddy/reverted/<time>/<path>` (nothing to copy for a deleted file).
fn keep_copy(root: &Path, path: &str, stamp: u64) -> AppResult<()> {
    // A deleted file has nothing to copy (and `resolve_inside` reports a missing file as an error).
    if root.join(path).symlink_metadata().is_err() {
        return Ok(());
    }
    let source = resolve_inside(root, path)?;
    if !source.is_file() {
        return Ok(());
    }
    let baddy = root.join(".baddy");
    let target = baddy.join("reverted").join(stamp.to_string()).join(path);
    if let Some(parent) = target.parent() {
        fs::create_dir_all(parent)?;
    }
    // `.baddy/` ignores itself, so the copies never show up as changes.
    let ignore = baddy.join(".gitignore");
    if !ignore.exists() {
        fs::write(&ignore, "*\n")?;
    }
    fs::copy(&source, &target)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::super::actions::stage_files;
    use super::super::status::git_status;
    use super::super::test_support::{git, repository};
    use super::*;

    fn paths(names: &[&str]) -> Vec<String> {
        names.iter().map(|name| (*name).to_owned()).collect()
    }

    #[test]
    fn restores_an_edited_file_and_keeps_a_copy_of_the_discarded_text() {
        let (_dir, root) = repository();
        fs::write(root.join("edit.txt"), "agent edit\n").unwrap();
        stage_files(&root, &paths(&["edit.txt"])).unwrap();

        revert_files(&root, &paths(&["edit.txt"])).unwrap();

        assert_eq!(fs::read_to_string(root.join("edit.txt")).unwrap(), "one\n");
        assert!(git_status(&root).unwrap().staged.is_empty());
        assert_eq!(git(&root, &["status", "--porcelain"]), "");
        let kept = fs::read_dir(root.join(".baddy/reverted"))
            .unwrap()
            .next()
            .unwrap()
            .unwrap();
        assert_eq!(
            fs::read_to_string(kept.path().join("edit.txt")).unwrap(),
            "agent edit\n"
        );
    }

    #[test]
    fn brings_back_a_deleted_file() {
        let (_dir, root) = repository();
        fs::remove_file(root.join("keep.txt")).unwrap();
        revert_files(&root, &paths(&["keep.txt"])).unwrap();
        assert_eq!(fs::read_to_string(root.join("keep.txt")).unwrap(), "same\n");
        assert!(!root.join(".baddy").exists());
    }

    #[test]
    fn refuses_paths_outside_the_project_before_touching_anything() {
        let (_dir, root) = repository();
        fs::write(root.join("edit.txt"), "agent edit\n").unwrap();
        let result = revert_files(&root, &paths(&["edit.txt", "../secret.txt"]));
        assert!(matches!(result, Err(AppError::OutsideWorkspace(_))));
        assert_eq!(
            fs::read_to_string(root.join("edit.txt")).unwrap(),
            "agent edit\n"
        );
    }

    /// Puts a real file into the user's Trash, so it is not part of the normal run:
    /// `cargo test reverts_a_new_file -- --ignored`.
    #[test]
    #[ignore = "moves a file into the real Trash"]
    fn reverts_a_new_file_by_trashing_it() {
        let (_dir, root) = repository();
        fs::write(root.join("new.txt"), "x\n").unwrap();
        stage_files(&root, &paths(&["new.txt"])).unwrap();
        revert_files(&root, &paths(&["new.txt"])).unwrap();
        assert!(!root.join("new.txt").exists());
        assert!(git_status(&root).unwrap().staged.is_empty());
    }
}
