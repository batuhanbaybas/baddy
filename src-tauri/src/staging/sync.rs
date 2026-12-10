//! How the checked-out branch stands against its remote, and pushing it.

use std::path::Path;

use git2::{BranchType, Repository};

use super::types::SyncState;
use crate::error::{AppError, AppResult};
use crate::worktrees::run_git;

/// Remote and upstream of the branch `HEAD` points at, and how many commits are not on the remote yet.
/// A detached `HEAD`, an unborn branch or a repository with no remote has nothing to push.
pub(super) fn sync_state(repository: &Repository, branch: Option<&str>) -> AppResult<SyncState> {
    let has_remote = !repository.remotes()?.is_empty();
    let (Some(branch), true) = (branch, has_remote) else {
        return Ok(SyncState {
            has_remote,
            ..SyncState::NONE
        });
    };
    let Ok(local) = repository.find_branch(branch, BranchType::Local) else {
        // Unborn branch: no commit exists yet.
        return Ok(SyncState {
            has_remote,
            ..SyncState::NONE
        });
    };
    let Some(head) = local.get().target() else {
        return Ok(SyncState {
            has_remote,
            ..SyncState::NONE
        });
    };
    let upstream = local
        .upstream()
        .ok()
        .and_then(|upstream| upstream.get().target());
    let (ahead, has_upstream) = match upstream {
        Some(remote) => (repository.graph_ahead_behind(head, remote)?.0, true),
        None => (count_commits(repository, head)?, local.upstream().is_ok()),
    };
    Ok(SyncState {
        has_remote,
        has_upstream,
        ahead: u32::try_from(ahead).unwrap_or(u32::MAX),
    })
}

fn count_commits(repository: &Repository, head: git2::Oid) -> AppResult<usize> {
    let mut walk = repository.revwalk()?;
    walk.push(head)?;
    Ok(walk.count())
}

/// Pushes the checked-out branch (explicit action only): to its upstream, or, when it has none yet, to
/// `origin` (or the only remote) while setting that as its upstream. Never forces and never pushes tags.
pub fn push_branch(root: &Path) -> AppResult<()> {
    let repository = Repository::open(root)?;
    let head = repository.find_reference("HEAD")?;
    let branch = head
        .symbolic_target()?
        .and_then(|target| target.strip_prefix("refs/heads/"))
        .ok_or_else(|| AppError::InvalidInput("switch to a branch before pushing".into()))?
        .to_owned();
    if repository.find_branch(&branch, BranchType::Local).is_err() {
        return Err(AppError::InvalidInput(
            "commit something before pushing".into(),
        ));
    }
    if repository
        .find_branch(&branch, BranchType::Local)?
        .upstream()
        .is_ok()
    {
        return run_git(root, &["push"]).map(|_| ());
    }
    let remotes = repository.remotes()?;
    let names: Vec<&str> = remotes.iter().flatten().flatten().collect();
    let remote = if names.contains(&"origin") {
        "origin"
    } else {
        match names.as_slice() {
            [only] => only,
            [] => {
                return Err(AppError::InvalidInput(
                    "this project has no remote to push to".into(),
                ));
            }
            _ => {
                return Err(AppError::InvalidInput(
                    "several remotes and no origin: push from a terminal".into(),
                ));
            }
        }
    };
    run_git(root, &["push", "--set-upstream", remote, &branch]).map(|_| ())
}

#[cfg(test)]
mod tests {
    use super::super::status::git_status;
    use super::super::test_support::{git, repository};
    use super::*;

    /// A repository whose `origin` is a bare repository next to it.
    fn with_remote() -> (tempfile::TempDir, std::path::PathBuf, tempfile::TempDir) {
        let (dir, root) = repository();
        let remote = tempfile::tempdir().unwrap();
        git(
            remote.path(),
            &["init", "-q", "--bare", "--initial-branch", "main"],
        );
        git(
            &root,
            &["remote", "add", "origin", remote.path().to_str().unwrap()],
        );
        (dir, root, remote)
    }

    #[test]
    fn no_remote_means_nothing_to_push() {
        let (_dir, root) = repository();
        let sync = git_status(&root).unwrap().sync;
        assert_eq!(sync, SyncState::NONE);
        assert_eq!(push_branch(&root).unwrap_err().kind(), "invalidInput");
    }

    #[test]
    fn the_first_push_publishes_the_branch_and_later_pushes_follow_it() {
        let (_dir, root, remote) = with_remote();
        let before = git_status(&root).unwrap().sync;
        assert_eq!(
            (before.has_remote, before.has_upstream, before.ahead),
            (true, false, 1)
        );

        push_branch(&root).unwrap();
        let after = git_status(&root).unwrap().sync;
        assert_eq!((after.has_upstream, after.ahead), (true, 0));
        assert_eq!(
            git(remote.path(), &["rev-parse", "main"]),
            git(&root, &["rev-parse", "HEAD"])
        );

        std::fs::write(root.join("edit.txt"), "two\n").unwrap();
        git(&root, &["commit", "-q", "-am", "two"]);
        assert_eq!(git_status(&root).unwrap().sync.ahead, 1);
        push_branch(&root).unwrap();
        assert_eq!(git_status(&root).unwrap().sync.ahead, 0);
        assert_eq!(
            git(remote.path(), &["rev-parse", "main"]),
            git(&root, &["rev-parse", "HEAD"])
        );
    }

    #[test]
    fn a_detached_head_cannot_be_pushed() {
        let (_dir, root, _remote) = with_remote();
        git(&root, &["checkout", "-q", "--detach"]);
        assert_eq!(push_branch(&root).unwrap_err().kind(), "invalidInput");
        assert_eq!(git_status(&root).unwrap().sync.ahead, 0);
    }
}
