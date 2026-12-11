//! The git panel: the branch, which changes are staged, and staging and committing them. Everything
//! happens on an explicit user action.

use std::sync::{Arc, Mutex};

use tauri::State;
use tokio::sync::mpsc;

use super::project::registered_root;
use crate::agent_session::{AgentEvent, AgentSessions, EventSink, Turn};
use crate::claude_account::{self, AccountState};
use crate::error::{AppError, AppResult};
use crate::projects::ProjectRegistry;
use crate::staging::{
    CommitSummary, GitStatus, clean_commit_message, commit_prompt, commit_staged, git_status,
    push_branch, revert_files, stage_files, staged_diff, unstage_files,
};

/// The checked-out branch and the staged paths of a registered project.
#[tauri::command]
pub async fn git_status_of_project(
    project_path: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<GitStatus> {
    let root = registered_root(&registry, &project_path)?;
    git_status(&root)
}

/// Stages these project-relative paths (added, edited, deleted or renamed files).
#[tauri::command]
pub async fn stage_files_of_project(
    project_path: String,
    paths: Vec<String>,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<()> {
    let root = registered_root(&registry, &project_path)?;
    stage_files(&root, &paths)
}

/// Unstages these paths; the files on disk keep their edits.
#[tauri::command]
pub async fn unstage_files_of_project(
    project_path: String,
    paths: Vec<String>,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<()> {
    let root = registered_root(&registry, &project_path)?;
    unstage_files(&root, &paths)
}

/// Commits what is staged with the user's message; refuses an empty message or nothing staged.
#[tauri::command]
pub async fn commit_staged_of_project(
    project_path: String,
    message: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<CommitSummary> {
    let root = registered_root(&registry, &project_path)?;
    commit_staged(&root, &message)
}

/// Pushes the checked-out branch to its remote (publishing it the first time). Never forces. Runs off the
/// async threads because the network can be slow.
#[tauri::command]
pub async fn push_project(
    project_path: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<()> {
    let root = registered_root(&registry, &project_path)?;
    tauri::async_runtime::spawn_blocking(move || push_branch(&root))
        .await
        .map_err(|error| AppError::Internal(error.to_string()))?
}

/// Asks the agent to write a commit message for what is staged. It runs in its own short-lived session
/// (the workspace's conversation is not touched), reads only the diff baddy hands it, and every tool it asks
/// for is refused. Nothing is committed; the user reads the message first.
#[tauri::command]
pub async fn suggest_commit_message(
    project_path: String,
    workspace_id: String,
    model_id: String,
    registry: State<'_, ProjectRegistry>,
    sessions: State<'_, AgentSessions>,
) -> AppResult<String> {
    let root = registered_root(&registry, &project_path)?;
    let staged = staged_diff(&root)?;
    let account = claude_account::status(claude_account::claude_program().as_deref()).await;
    if account.state != AccountState::SignedIn {
        return Err(AppError::InvalidInput(
            "sign in to Claude first (Agents page)".into(),
        ));
    }

    let session_id = format!("{workspace_id}:commit-message");
    let reply = Arc::new(Mutex::new(String::new()));
    let (permissions, mut requests) = mpsc::unbounded_channel::<String>();
    let sink: EventSink = {
        let reply = reply.clone();
        Arc::new(move |event| match event {
            AgentEvent::Message { text, .. } => {
                if let Ok(mut reply) = reply.lock() {
                    reply.push_str(&text);
                }
            }
            AgentEvent::Permission { request_id, .. } => {
                let _ = permissions.send(request_id);
            }
            _ => {}
        })
    };
    let turn = Turn {
        agent_id: "claude-code".to_owned(),
        text: commit_prompt(&staged),
        mode_id: "plan".to_owned(),
        model_id,
    };
    let send = sessions.send(&session_id, root, turn, sink);
    tokio::pin!(send);
    let result = loop {
        tokio::select! {
            result = &mut send => break result,
            Some(request_id) = requests.recv() => {
                // The agent was told to use no tools; a request for one is refused.
                let _ = sessions.answer_permission(&session_id, &request_id, None);
            }
        }
    };
    // One message per session: it is not kept around for the next time.
    sessions.reset(&session_id)?;
    result?;

    let message = reply
        .lock()
        .map(|reply| clean_commit_message(&reply))
        .unwrap_or_default();
    if message.is_empty() {
        return Err(AppError::Internal(
            "the agent did not write a commit message".into(),
        ));
    }
    Ok(message)
}

/// Discards these files' changes after the user confirmed it: a file in the last commit gets its committed
/// content back (a copy of what is discarded is kept in `.baddy/reverted/`); a new file goes to the Trash.
#[tauri::command]
pub async fn revert_project_files(
    project_path: String,
    paths: Vec<String>,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<()> {
    let root = registered_root(&registry, &project_path)?;
    revert_files(&root, &paths)
}
