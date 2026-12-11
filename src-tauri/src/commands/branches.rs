//! The project's local branches: list, create, switch and delete. Each write is an explicit user action
//! (git itself refuses anything that would lose work). Runs off the async threads: git may take a moment.

use tauri::State;

use super::project::registered_root;
use crate::error::{AppError, AppResult};
use crate::projects::ProjectRegistry;
use crate::staging::{create_branch, delete_branch, list_branches, switch_branch};

async fn blocking<T: Send + 'static>(
    work: impl FnOnce() -> AppResult<T> + Send + 'static,
) -> AppResult<T> {
    tauri::async_runtime::spawn_blocking(work)
        .await
        .map_err(|error| AppError::Internal(error.to_string()))?
}

/// The local branch names of a registered project, sorted.
#[tauri::command]
pub async fn list_project_branches(
    project_path: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<Vec<String>> {
    let root = registered_root(&registry, &project_path)?;
    blocking(move || list_branches(&root)).await
}

/// Creates a branch from the current commit and switches to it; uncommitted changes come along.
#[tauri::command]
pub async fn create_project_branch(
    project_path: String,
    name: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<()> {
    let root = registered_root(&registry, &project_path)?;
    blocking(move || create_branch(&root, &name)).await
}

/// Switches to an existing local branch; git refuses when uncommitted changes would be overwritten.
#[tauri::command]
pub async fn switch_project_branch(
    project_path: String,
    name: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<()> {
    let root = registered_root(&registry, &project_path)?;
    blocking(move || switch_branch(&root, &name)).await
}

/// Deletes a local branch that is not checked out and whose commits are on another branch too.
#[tauri::command]
pub async fn delete_project_branch(
    project_path: String,
    name: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<()> {
    let root = registered_root(&registry, &project_path)?;
    blocking(move || delete_branch(&root, &name)).await
}
