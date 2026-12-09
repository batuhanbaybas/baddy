//! Opening the project's git repository (read-only, libgit2) and its `HEAD` tree.

use std::path::Path;

use git2::{ErrorCode, Repository, Tree};

use crate::error::AppResult;

pub(super) fn open_repository(root: &Path) -> AppResult<Option<Repository>> {
    match Repository::open(root) {
        Ok(repository) => Ok(Some(repository)),
        Err(error) if error.code() == ErrorCode::NotFound => Ok(None),
        Err(error) => Err(error.into()),
    }
}

/// `HEAD`'s tree, or `None` in a repository without commits yet.
pub(super) fn head_tree(repository: &Repository) -> AppResult<Option<Tree<'_>>> {
    match repository.head() {
        Ok(head) => Ok(Some(head.peel_to_tree()?)),
        Err(error) if matches!(error.code(), ErrorCode::UnbornBranch | ErrorCode::NotFound) => {
            Ok(None)
        }
        Err(error) => Err(error.into()),
    }
}
