//! Saving and restoring each workspace's review and chats.
//! The webview never gets file access; it only sends and receives these typed values.

use tauri::State;

use crate::commands::project::registered_root;
use crate::error::AppResult;
use crate::persistence::{
    ChatsFile, ReviewFile, read_chats, read_review, write_chats, write_review,
};
use crate::projects::ProjectRegistry;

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
