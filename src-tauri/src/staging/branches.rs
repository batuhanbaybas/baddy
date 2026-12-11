//! The project's local branches: listing them, and creating, switching and deleting one (explicit user
//! actions, through the user's own `git`). Nothing here forces: a switch that would overwrite uncommitted
//! changes and a delete that would lose commits are refused by git, and its reason reaches the user.

use std::path::Path;

use crate::error::{AppError, AppResult};
use crate::worktrees::run_git;

/// The local branch names, sorted.
pub fn list_branches(root: &Path) -> AppResult<Vec<String>> {
    let output = run_git(
        root,
        &[
            "for-each-ref",
            "--sort=refname",
            "--format=%(refname:short)",
            "refs/heads/",
        ],
    )?;
    Ok(output
        .lines()
        .map(str::to_owned)
        .filter(|name| !name.is_empty())
        .collect())
}

/// Refuses a name git would not accept as a branch (spaces, `..`, a leading `-`, ...).
fn check_branch_name(root: &Path, name: &str) -> AppResult<()> {
    let valid = !name.is_empty()
        && !name.starts_with('-')
        && run_git(root, &["check-ref-format", "--branch", name]).is_ok();
    if valid {
        Ok(())
    } else {
        Err(AppError::InvalidInput(format!(
            "\"{name}\" is not a valid branch name"
        )))
    }
}

fn ensure_exists(root: &Path, name: &str) -> AppResult<()> {
    check_branch_name(root, name)?;
    if list_branches(root)?.iter().any(|branch| branch == name) {
        Ok(())
    } else {
        Err(AppError::NotFound(format!("branch {name}")))
    }
}

/// Creates a branch from the current commit and switches to it; uncommitted changes come along.
pub fn create_branch(root: &Path, name: &str) -> AppResult<()> {
    check_branch_name(root, name)?;
    if list_branches(root)?.iter().any(|branch| branch == name) {
        return Err(AppError::Conflict(format!(
            "a branch named {name} already exists"
        )));
    }
    run_git(root, &["switch", "--create", name]).map(|_| ())
}

/// Switches to an existing local branch. Uncommitted changes come along; git refuses when they would be
/// overwritten, and nothing changes then.
pub fn switch_branch(root: &Path, name: &str) -> AppResult<()> {
    ensure_exists(root, name)?;
    run_git(root, &["switch", "--no-guess", name]).map(|_| ())
}

/// Deletes a local branch that is not checked out, only when its commits are on another branch too (`-d`,
/// never `-D`), so no commit is lost.
pub fn delete_branch(root: &Path, name: &str) -> AppResult<()> {
    ensure_exists(root, name)?;
    let current = run_git(root, &["symbolic-ref", "--quiet", "--short", "HEAD"]).ok();
    if current.as_deref() == Some(name) {
        return Err(AppError::InvalidInput(format!(
            "{name} is the current branch: switch to another one before deleting it"
        )));
    }
    run_git(root, &["branch", "--delete", name])
        .map(|_| ())
        .map_err(|error| {
            if error.to_string().contains("not fully merged") {
                AppError::InvalidInput(format!(
                    "{name} has commits that are on no other branch, so it was kept"
                ))
            } else {
                error
            }
        })
}

#[cfg(test)]
mod tests {
    use super::super::test_support::{git, repository};
    use super::*;

    fn current(root: &Path) -> String {
        git(root, &["symbolic-ref", "--short", "HEAD"])
    }

    #[test]
    fn creates_a_branch_and_switches_to_it_keeping_uncommitted_changes() {
        let (_dir, root) = repository();
        std::fs::write(root.join("edit.txt"), "draft\n").unwrap();
        create_branch(&root, "feature/login").unwrap();
        assert_eq!(current(&root), "feature/login");
        assert_eq!(list_branches(&root).unwrap(), ["feature/login", "main"]);
        assert_eq!(
            std::fs::read_to_string(root.join("edit.txt")).unwrap(),
            "draft\n"
        );
    }

    #[test]
    fn refuses_invalid_or_taken_names() {
        let (_dir, root) = repository();
        for name in ["", "two words", "a..b", "-f", "ends.lock"] {
            assert_eq!(
                create_branch(&root, name).unwrap_err().kind(),
                "invalidInput",
                "{name}"
            );
        }
        assert_eq!(create_branch(&root, "main").unwrap_err().kind(), "conflict");
    }

    #[test]
    fn switches_between_existing_branches_only() {
        let (_dir, root) = repository();
        create_branch(&root, "other").unwrap();
        switch_branch(&root, "main").unwrap();
        assert_eq!(current(&root), "main");
        assert_eq!(
            switch_branch(&root, "missing").unwrap_err().kind(),
            "notFound"
        );
    }

    #[test]
    fn a_switch_that_would_overwrite_changes_is_refused() {
        let (_dir, root) = repository();
        create_branch(&root, "other").unwrap();
        std::fs::write(root.join("edit.txt"), "other\n").unwrap();
        git(&root, &["commit", "-q", "-am", "other"]);
        git(&root, &["switch", "-q", "main"]);
        std::fs::write(root.join("edit.txt"), "unsaved\n").unwrap();
        assert_eq!(switch_branch(&root, "other").unwrap_err().kind(), "git");
        assert_eq!(current(&root), "main");
        assert_eq!(
            std::fs::read_to_string(root.join("edit.txt")).unwrap(),
            "unsaved\n"
        );
    }

    #[test]
    fn deletes_merged_branches_but_keeps_the_current_and_unmerged_ones() {
        let (_dir, root) = repository();
        create_branch(&root, "merged").unwrap();
        create_branch(&root, "unmerged").unwrap();
        std::fs::write(root.join("edit.txt"), "only here\n").unwrap();
        git(&root, &["commit", "-q", "-am", "only here"]);
        assert_eq!(
            delete_branch(&root, "unmerged").unwrap_err().kind(),
            "invalidInput"
        );
        switch_branch(&root, "main").unwrap();

        delete_branch(&root, "merged").unwrap();
        assert_eq!(
            delete_branch(&root, "main").unwrap_err().kind(),
            "invalidInput"
        );
        assert_eq!(
            delete_branch(&root, "unmerged").unwrap_err().kind(),
            "invalidInput"
        );
        assert_eq!(list_branches(&root).unwrap(), ["main", "unmerged"]);
    }
}
