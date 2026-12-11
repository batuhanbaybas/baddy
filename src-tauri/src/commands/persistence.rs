//! Saving and restoring what the user built: the app state at startup and each workspace's review.
//! The webview never gets file access; it only sends and receives these typed values.

use std::collections::HashSet;
use std::path::{Path, PathBuf};

use tauri::{AppHandle, Manager, State};

use crate::commands::project::registered_root;
use crate::error::{AppError, AppResult};
use crate::persistence::{
    AppStateFile, ChatsFile, ReviewFile, read_app_state, read_chats, read_review, write_app_state,
    write_chats, write_review,
};
use crate::projects::ProjectRegistry;

fn state_path(app: &AppHandle) -> AppResult<PathBuf> {
    let folder = app
        .path()
        .app_data_dir()
        .map_err(|error| AppError::Internal(error.to_string()))?;
    Ok(folder.join("state.json"))
}

/// The saved projects, workspaces and open files, or `None` on a first run. Every saved project folder
/// that still exists is registered again, which is what allows reading inside it after a restart.
#[tauri::command]
pub async fn load_app_state(
    app: AppHandle,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<Option<AppStateFile>> {
    let Some(state) = read_app_state(&state_path(&app)?)? else {
        return Ok(None);
    };
    for folder in state
        .projects
        .iter()
        .filter_map(|project| project.folder.as_ref())
    {
        // A folder that was moved or deleted stays in the list; its files report `notFound`.
        if let Ok(root) = Path::new(&folder.path).canonicalize()
            && root.is_dir()
        {
            registry.register(root)?;
        }
    }
    Ok(Some(state))
}

/// Saves the app state. A project folder is only accepted when it is registered (picked in this run) or
/// was already in the saved file, so the webview cannot grant itself access to a folder by saving it.
#[tauri::command]
pub async fn save_app_state(
    app: AppHandle,
    state: AppStateFile,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<()> {
    let path = state_path(&app)?;
    let known: HashSet<String> = read_app_state(&path)
        .ok()
        .flatten()
        .map(|saved| {
            saved
                .projects
                .into_iter()
                .filter_map(|project| project.folder.map(|folder| folder.path))
                .collect()
        })
        .unwrap_or_default();
    for folder in state
        .projects
        .iter()
        .filter_map(|project| project.folder.as_ref())
    {
        let registered = Path::new(&folder.path)
            .canonicalize()
            .is_ok_and(|root| registry.is_root(&root).unwrap_or(false));
        if !registered && !known.contains(&folder.path) {
            return Err(AppError::OutsideWorkspace(folder.path.clone()));
        }
    }
    write_app_state(&path, &state)
}

/// The saved review (comments) of a workspace, or `None` when it has none yet.
#[tauri::command]
pub async fn load_review(
    project_path: String,
    session_id: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<Option<ReviewFile>> {
    let root = registered_root(&registry, &project_path)?;
    read_review(&root, &session_id)
}

/// Saves a workspace's review to `<project>/.baddy/reviews/<sessionId>.json`.
#[tauri::command]
pub async fn save_review(
    project_path: String,
    session_id: String,
    review: ReviewFile,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<()> {
    let root = registered_root(&registry, &project_path)?;
    write_review(&root, &session_id, &review)
}

/// The saved chats of a workspace, or `None` when it has none yet.
#[tauri::command]
pub async fn load_chats(
    project_path: String,
    workspace_id: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<Option<ChatsFile>> {
    let root = registered_root(&registry, &project_path)?;
    read_chats(&root, &workspace_id)
}

/// Saves a workspace's chats to `<project>/.baddy/chats/<workspaceId>.json`.
#[tauri::command]
pub async fn save_chats(
    project_path: String,
    workspace_id: String,
    chats: ChatsFile,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<()> {
    let root = registered_root(&registry, &project_path)?;
    write_chats(&root, &workspace_id, &chats)
}
