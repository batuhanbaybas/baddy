//! The branch name and the paths whose change is staged.

use std::path::Path;

use git2::{ErrorCode, Repository, Status, StatusOptions};

use super::sync::sync_state;
use super::types::{GitStatus, SyncState};
use crate::error::AppResult;
use crate::files::to_slash_path;

const STAGED: Status = Status::INDEX_NEW
    .union(Status::INDEX_MODIFIED)
    .union(Status::INDEX_DELETED)
    .union(Status::INDEX_RENAMED)
    .union(Status::INDEX_TYPECHANGE);

/// The checked-out branch and every path whose change is in the index (renames list the new path).
pub fn git_status(root: &Path) -> AppResult<GitStatus> {
    let repository = match Repository::open(root) {
        Ok(repository) => repository,
        Err(error) if error.code() == ErrorCode::NotFound => {
            return Ok(GitStatus {
                is_git_repo: false,
                branch: None,
                staged: Vec::new(),
                sync: SyncState::NONE,
            });
        }
        Err(error) => return Err(error.into()),
    };
    let mut options = StatusOptions::new();
    options.include_untracked(false).renames_head_to_index(true);
    let statuses = repository.statuses(Some(&mut options))?;
    let mut staged: Vec<String> = statuses
        .iter()
        .filter(|entry| entry.status().intersects(STAGED))
        .filter_map(|entry| {
            let delta = entry.head_to_index()?;
            let file = delta.new_file().path().or(delta.old_file().path())?;
            Some(to_slash_path(file))
        })
        .collect();
    staged.sort();
    let branch = branch_name(&repository)?;
    let sync = sync_state(&repository, branch.as_deref())?;
    Ok(GitStatus {
        is_git_repo: true,
        branch,
        staged,
        sync,
    })
}

/// The branch `HEAD` points at, also before its first commit; `None` when `HEAD` is detached.
fn branch_name(repository: &Repository) -> AppResult<Option<String>> {
    // `HEAD` itself (not what it resolves to) names the branch, so this works with no commit yet.
    let head = repository.find_reference("HEAD")?;
    let target = head.symbolic_target()?;
    Ok(target
        .and_then(|target| target.strip_prefix("refs/heads/"))
        .map(str::to_owned))
}
