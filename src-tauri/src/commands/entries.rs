//! Creating and moving files and folders in a project (the file tree's actions). Each is an explicit
//! user action; nothing is ever replaced, and a delete goes to the Trash.

use tauri::State;

use super::project::registered_root;
use crate::error::AppResult;
use crate::files::{
    create_file, create_folder, duplicate_entry, move_entry, rename_entry, trash_entry,
};
use crate::projects::ProjectRegistry;

/// A new empty file in `parent_dir` (empty for the root); returns its project-relative path.
#[tauri::command]
pub async fn create_project_file(
    project_path: String,
    parent_dir: String,
    name: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<String> {
    create_file(
        &registered_root(&registry, &project_path)?,
        &parent_dir,
        &name,
    )
}

/// A new empty folder in `parent_dir` (empty for the root); returns its project-relative path.
#[tauri::command]
pub async fn create_project_folder(
    project_path: String,
    parent_dir: String,
    name: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<String> {
    create_folder(
        &registered_root(&registry, &project_path)?,
        &parent_dir,
        &name,
    )
}

/// Moves a file or folder into `to_dir` (empty for the root); returns its new project-relative path.
#[tauri::command]
pub async fn move_project_entry(
    project_path: String,
    from: String,
    to_dir: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<String> {
    move_entry(&registered_root(&registry, &project_path)?, &from, &to_dir)
}

/// Renames a file or folder in its own folder; returns its new project-relative path. Never replaces anything.
#[tauri::command]
pub async fn rename_project_entry(
    project_path: String,
    path: String,
    new_name: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<String> {
    rename_entry(
        &registered_root(&registry, &project_path)?,
        &path,
        &new_name,
    )
}

/// Copies a file or folder next to itself as "<name> copy"; returns the copy's project-relative path. Never replaces anything.
#[tauri::command]
pub async fn duplicate_project_entry(
    project_path: String,
    path: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<String> {
    duplicate_entry(&registered_root(&registry, &project_path)?, &path)
}

/// Moves a file or folder to the system Trash (the user confirmed it); it can be restored from there.
#[tauri::command]
pub async fn delete_project_entry(
    project_path: String,
    path: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<()> {
    trash_entry(&registered_root(&registry, &project_path)?, &path)
}
