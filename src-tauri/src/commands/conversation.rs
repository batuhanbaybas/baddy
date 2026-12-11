//! Commands for the conversation with the agent: send a message, answer a permission request, stop a turn,
//! start over. One long-lived session per workspace lives in `agent_session.rs`.

use std::path::PathBuf;
use std::sync::Arc;

use tauri::State;
use tauri::ipc::Channel;

use crate::agent_launch::is_installed;
use crate::agent_session::{AgentEvent, AgentSessions, EventSink, Turn, TurnResult};
use crate::agents::{AgentMessage, Connection, agent_catalog, provider, validate_message};
use crate::claude_account::{self, AccountState};
use crate::error::{AppError, AppResult};
use crate::projects::ProjectRegistry;

/// Sends a message to the agent in the workspace's conversation and waits until the turn ends. What the agent
/// does meanwhile (text, tool calls, permission requests) arrives on `on_event`.
#[tauri::command]
pub async fn send_agent_message(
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
    let catalog = agent_catalog();
    let agent = catalog
        .iter()
        .find(|agent| agent.id == request.agent_id)
        .ok_or_else(|| AppError::NotFound(format!("agent '{}'", request.agent_id)))?;
    if !provider(&agent.id).is_some_and(is_installed) {
        return Err(AppError::InvalidInput(match &agent.connection {
            Connection::Terminal { install, .. } => {
                format!(
                    "{} is not installed. Install it with: {install}",
                    agent.name
                )
            }
            Connection::Claude => "Node.js is needed to run Claude Code".into(),
        }));
    }
    if agent.connection == Connection::Claude {
        let account = claude_account::status(claude_account::claude_program().as_deref()).await;
        if account.state != AccountState::SignedIn {
            return Err(AppError::InvalidInput(
                "sign in to Claude first (Agents page)".into(),
            ));
        }
    }
    let sink: EventSink = Arc::new(move |event| {
        // A closed channel means the window went away; the turn still finishes on its own.
        let _ = on_event.send(event);
    });
    let turn = Turn {
        agent_id: request.agent_id,
        text: request.message.trim().to_owned(),
        mode_id: request.mode_id,
        model_id: request.model_id,
    };
    sessions
        .send(&request.workspace_id, project_path, turn, sink)
        .await
}

/// The user's answer to a permission request the agent is waiting on: an option the agent offered, or `None`
/// to refuse.
#[tauri::command]
pub fn answer_agent_permission(
    sessions: State<'_, AgentSessions>,
    workspace_id: String,
    request_id: String,
    option_id: Option<String>,
) -> AppResult<()> {
    sessions.answer_permission(&workspace_id, &request_id, option_id)
}

/// Asks the agent to stop what it is doing in this workspace.
#[tauri::command]
pub fn cancel_agent_turn(
    sessions: State<'_, AgentSessions>,
    workspace_id: String,
) -> AppResult<()> {
    sessions.cancel(&workspace_id)
}

/// Ends the workspace's conversation; the next message starts a new one.
#[tauri::command]
pub fn reset_agent_conversation(
    sessions: State<'_, AgentSessions>,
    workspace_id: String,
) -> AppResult<()> {
    sessions.reset(&workspace_id)
}
