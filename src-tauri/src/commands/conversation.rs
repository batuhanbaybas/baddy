//! Commands for the conversation with the agent: send a message, answer a permission request, stop a turn,
//! start over. One long-lived session per chat lives in `agent_session.rs`.

use std::path::PathBuf;
use std::sync::Arc;

use tauri::ipc::Channel;
use tauri::{AppHandle, State};

use crate::agent_session::{AgentEvent, AgentSessions, EventSink, Turn, TurnResult};
use crate::agents::{AgentMessage, agent_catalog, validate_message};
use crate::claude_account::{self, AccountState};
use crate::error::{AppError, AppResult};
use crate::projects::ProjectRegistry;

/// Sends a message to the agent in the chat's conversation and waits until the turn ends. What the agent
/// does meanwhile (text, tool calls, permission requests) arrives on `on_event`.
#[tauri::command]
pub async fn send_agent_message(
    app: AppHandle,
    registry: State<'_, ProjectRegistry>,
    sessions: State<'_, AgentSessions>,
    request: AgentMessage,
    on_event: Channel<AgentEvent>,
) -> AppResult<TurnResult> {
    validate_message(&agent_catalog(), &request)?;
    let project_path = PathBuf::from(&request.project_path);
    if !registry.is_root(&project_path)? {
        return Err(AppError::OutsideWorkspace(request.project_path));
    }
    let account = claude_account::status(claude_account::claude_program().as_deref()).await;
    if account.state != AccountState::SignedIn {
        return Err(AppError::InvalidInput(
            "sign in to Claude first (Agents page)".into(),
        ));
    }
    let sink: EventSink = Arc::new(move |event| {
        // A closed channel means the window went away; the turn still finishes on its own.
        let _ = on_event.send(event);
    });
    let turn = Turn {
        instructions: super::rules::instructions(&app, &request.project_path)?,
        text: request.message.trim().to_owned(),
        mode_id: request.mode_id,
        model_id: request.model_id,
    };
    sessions
        .send(&request.chat_id, project_path, turn, sink)
        .await
}

/// The user's answer to a permission request the agent is waiting on: an option the agent offered, or `None`
/// to refuse.
#[tauri::command]
pub fn answer_agent_permission(
    sessions: State<'_, AgentSessions>,
    chat_id: String,
    request_id: String,
    option_id: Option<String>,
) -> AppResult<()> {
    sessions.answer_permission(&chat_id, &request_id, option_id)
}

/// Asks the agent to stop what it is doing in this chat.
#[tauri::command]
pub fn cancel_agent_turn(sessions: State<'_, AgentSessions>, chat_id: String) -> AppResult<()> {
    sessions.cancel(&chat_id)
}

/// Ends the chat's agent session; the next message starts a new one.
#[tauri::command]
pub fn reset_agent_conversation(
    sessions: State<'_, AgentSessions>,
    chat_id: String,
) -> AppResult<()> {
    sessions.reset(&chat_id)
}
