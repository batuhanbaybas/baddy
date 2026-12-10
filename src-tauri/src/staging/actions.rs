//! Staging and committing, through the user's own `git`. Every path is checked first, and git reads
//! them literally (no globs), so a file named `*` is just a file.

use std::path::Path;

use super::status::git_status;
use super::types::CommitSummary;
use crate::error::{AppError, AppResult};
use crate::files::ensure_plain_relative;
use crate::worktrees::run_git;

/// Runs `git --literal-pathspecs <command...> -- <paths>` after checking the paths.
fn run_on_paths(root: &Path, command: &[&str], paths: &[String]) -> AppResult<()> {
    if paths.is_empty() {
        return Ok(());
    }
    for path in paths {
        ensure_plain_relative(path)?;
    }
    let mut args = vec!["--literal-pathspecs"];
    args.extend_from_slice(command);
    args.push("--");
    args.extend(paths.iter().map(String::as_str));
    run_git(root, &args).map(|_| ())
}

/// Adds these paths' changes to the index (new, edited, deleted or renamed files alike).
pub fn stage_files(root: &Path, paths: &[String]) -> AppResult<()> {
    run_on_paths(root, &["add", "-A"], paths)
}

/// Takes these paths' changes out of the index again; the files themselves are not touched.
pub fn unstage_files(root: &Path, paths: &[String]) -> AppResult<()> {
    // `restore --staged` needs a first commit to restore from; before it, staging is just "known to git".
    let has_commit = run_git(root, &["rev-parse", "--verify", "--quiet", "HEAD"]).is_ok();
    let command: &[&str] = if has_commit {
        &["restore", "--staged"]
    } else {
        &["rm", "--cached", "-r", "-q"]
    };
    run_on_paths(root, command, paths)
}

/// Commits what is staged, with the user's message (explicit action only). Refuses an empty message
/// or an empty index, so a click never makes an empty commit.
pub fn commit_staged(root: &Path, message: &str) -> AppResult<CommitSummary> {
    let message = message.trim();
    if message.is_empty() {
        return Err(AppError::InvalidInput("the commit message is empty".into()));
    }
    if git_status(root)?.staged.is_empty() {
        return Err(AppError::InvalidInput("no files are staged".into()));
    }
    run_git(root, &["commit", "-m", message])?;
    Ok(CommitSummary {
        id: run_git(root, &["rev-parse", "--short", "HEAD"])?,
        summary: message.lines().next().unwrap_or_default().to_owned(),
    })
}

#[cfg(test)]
mod tests {
    use std::fs;

    use super::super::test_support::{git, repository};
    use super::*;

    fn paths(names: &[&str]) -> Vec<String> {
        names.iter().map(|name| (*name).to_owned()).collect()
    }

    #[test]
    fn stages_and_unstages_edited_new_and_deleted_files() {
        let (_dir, root) = repository();
        fs::write(root.join("edit.txt"), "two\n").unwrap();
        fs::write(root.join("new.txt"), "x\n").unwrap();
        fs::remove_file(root.join("keep.txt")).unwrap();
        assert_eq!(git_status(&root).unwrap().staged, Vec::<String>::new());

        stage_files(&root, &paths(&["edit.txt", "new.txt", "keep.txt"])).unwrap();
        assert_eq!(
            git_status(&root).unwrap().staged,
            ["edit.txt", "keep.txt", "new.txt"]
        );

        unstage_files(&root, &paths(&["new.txt", "keep.txt"])).unwrap();
        assert_eq!(git_status(&root).unwrap().staged, ["edit.txt"]);
        assert_eq!(fs::read_to_string(root.join("new.txt")).unwrap(), "x\n");
    }

    #[test]
    fn commits_only_what_is_staged() {
        let (_dir, root) = repository();
        fs::write(root.join("edit.txt"), "two\n").unwrap();
        fs::write(root.join("new.txt"), "x\n").unwrap();
        stage_files(&root, &paths(&["edit.txt"])).unwrap();

        let commit = commit_staged(&root, "  Update edit\n\nlonger body  ").unwrap();
        assert_eq!(commit.summary, "Update edit");
        assert_eq!(commit.id, git(&root, &["rev-parse", "--short", "HEAD"]));
        assert_eq!(
            git(&root, &["log", "-1", "--format=%B"]),
            "Update edit\n\nlonger body"
        );
        assert_eq!(git(&root, &["status", "--porcelain"]), "?? new.txt");
        assert!(git_status(&root).unwrap().staged.is_empty());
    }

    #[test]
    fn refuses_an_empty_message_an_empty_index_and_paths_outside_the_project() {
        let (_dir, root) = repository();
        fs::write(root.join("edit.txt"), "two\n").unwrap();
        stage_files(&root, &paths(&["edit.txt"])).unwrap();
        assert!(matches!(
            commit_staged(&root, "   "),
            Err(AppError::InvalidInput(_))
        ));
        unstage_files(&root, &paths(&["edit.txt"])).unwrap();
        assert!(matches!(
            commit_staged(&root, "nothing"),
            Err(AppError::InvalidInput(_))
        ));
        assert!(matches!(
            stage_files(&root, &paths(&["../secret.txt"])),
            Err(AppError::OutsideWorkspace(_))
        ));
    }

    #[test]
    fn reads_the_branch_also_before_the_first_commit_and_outside_a_repository() {
        let (_dir, root) = repository();
        assert_eq!(git_status(&root).unwrap().branch.as_deref(), Some("main"));

        let fresh = tempfile::tempdir().unwrap();
        let fresh_root = fresh.path().canonicalize().unwrap();
        git(&fresh_root, &["init", "-q", "--initial-branch", "trunk"]);
        fs::write(fresh_root.join("a.txt"), "a\n").unwrap();
        stage_files(&fresh_root, &paths(&["a.txt"])).unwrap();
        let status = git_status(&fresh_root).unwrap();
        assert_eq!(
            (status.branch.as_deref(), status.staged),
            (Some("trunk"), vec!["a.txt".to_owned()])
        );
        unstage_files(&fresh_root, &paths(&["a.txt"])).unwrap();
        assert!(git_status(&fresh_root).unwrap().staged.is_empty());

        let plain = tempfile::tempdir().unwrap();
        let status = git_status(&plain.path().canonicalize().unwrap()).unwrap();
        assert!(!status.is_git_repo && status.branch.is_none());
    }
}
