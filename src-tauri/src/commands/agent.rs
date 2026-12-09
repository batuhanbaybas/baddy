//! The agent baddy sends instructions and review feedback to: Claude Code, with the user's own Claude account
//! (`claude_account.rs`). baddy provides no account; the user signs in with Anthropic and never types a
//! credential into baddy. Shapes match `src/shared/types/agent.ts` field by field.

use std::sync::{Arc, Mutex};

use std::path::PathBuf;
use std::time::Duration;

use serde::{Deserialize, Serialize};
use tauri::State;
use tauri::ipc::Channel;
use tokio::sync::Notify;

use crate::acp::{self, LaunchSpec};
use crate::agent_session::{AgentEvent, AgentSessions, EventSink, Turn, TurnResult};
use crate::executables::{find_executable, search_dirs};
use crate::projects::ProjectRegistry;

use crate::claude_account::{self, AccountState, ClaudeAccount, SIGN_IN_LIMIT, SignInMethod};
use crate::error::{AppError, AppResult};

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentModel {
    /// Value passed to the agent (e.g. a CLI `--model` alias).
    pub id: String,
    /// Label shown in the UI.
    pub name: String,
    /// The agent's own note on the model, usually naming its version ("Opus 4.5 · Best for most tasks");
    /// `None` in the built-in list.
    pub description: Option<String>,
}

/// How the agent treats its own actions (e.g. asking before every edit, or planning only).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentMode {
    /// Value passed to the agent (Claude Code's permission mode).
    pub id: String,
    /// Label shown in the UI.
    pub name: String,
    /// One plain sentence on what the mode means for the user.
    pub description: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Agent {
    pub id: String,
    pub name: String,
    /// Never empty; the first model is the agent's default.
    pub models: Vec<AgentModel>,
    /// Never empty; the first mode is the agent's default.
    pub modes: Vec<AgentMode>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentMessage {
    /// The workspace whose conversation this message belongs to.
    pub workspace_id: String,
    /// The project folder the agent works in; must be a registered project root.
    pub project_path: String,
    pub agent_id: String,
    pub model_id: String,
    pub mode_id: String,
    pub message: String,
}

fn model(id: &str, name: &str) -> AgentModel {
    AgentModel {
        id: id.into(),
        name: name.into(),
        description: None,
    }
}

fn mode(id: &str, name: &str, description: &str) -> AgentMode {
    AgentMode {
        id: id.into(),
        name: name.into(),
        description: description.into(),
    }
}

fn agent(id: &str, name: &str, models: Vec<AgentModel>, modes: Vec<AgentMode>) -> Agent {
    Agent {
        id: id.into(),
        name: name.into(),
        models,
        modes,
    }
}

/// The agents baddy offers. Only Claude Code for now.
pub fn agent_catalog() -> Vec<Agent> {
    vec![agent(
        "claude-code",
        "Claude Code",
        vec![
            model("default", "Default"),
            model("opus", "Opus"),
            model("sonnet", "Sonnet"),
            model("haiku", "Haiku"),
        ],
        // Claude Code's permission modes. "Bypass permissions" is left out on purpose: baddy is for reviewing,
        // so the agent never skips asking. Once sessions exist the agent's own list replaces this one.
        vec![
            mode(
                "default",
                "Ask before edits",
                "Claude asks before it changes a file.",
            ),
            mode(
                "acceptEdits",
                "Edit automatically",
                "Claude edits files without asking; you review the changes afterwards.",
            ),
            mode(
                "plan",
                "Plan only",
                "Claude only describes what it would do and changes nothing.",
            ),
        ],
    )]
}

/// Whether `id` looks like a model value an agent can name: its built-in aliases, or any value from the agent's
/// own list (`list_agent_models`, e.g. `claude-opus-5`). The agent decides whether it knows it.
fn is_model_value(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 100
        && id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.' | ':' | '[' | ']'))
}

/// Checks that a message targets a known agent, a model value and a known mode, and is not blank.
pub fn validate_message(catalog: &[Agent], request: &AgentMessage) -> AppResult<()> {
    let agent = catalog
        .iter()
        .find(|agent| agent.id == request.agent_id)
        .ok_or_else(|| AppError::NotFound(format!("agent '{}'", request.agent_id)))?;
    if !is_model_value(&request.model_id) {
        return Err(AppError::NotFound(format!(
            "model '{}' for {}",
            request.model_id, agent.name
        )));
    }
    if !agent.modes.iter().any(|mode| mode.id == request.mode_id) {
        return Err(AppError::NotFound(format!(
            "mode '{}' for {}",
            request.mode_id, agent.name
        )));
    }
    if request.message.trim().is_empty() {
        return Err(AppError::InvalidInput("the message is empty".into()));
    }
    Ok(())
}

#[tauri::command]
pub fn list_agents() -> AppResult<Vec<Agent>> {
    Ok(agent_catalog())
}

/// How long listing the models may take: the first run downloads the adapter with `npx`.
const MODEL_LIST_LIMIT: Duration = Duration::from_secs(90);

/// The models the agent itself offers, with their full names and versions ("Opus 5.5"). Starts the agent, opens a
/// session in an empty folder of baddy's own (no project is read and nothing is sent to the model) and stops it.
#[tauri::command]
pub async fn list_agent_models(agent_id: String) -> AppResult<Vec<AgentModel>> {
    if !agent_catalog().iter().any(|agent| agent.id == agent_id) {
        return Err(AppError::NotFound(format!("agent '{agent_id}'")));
    }
    let folder = std::env::temp_dir().join("baddy-model-list");
    std::fs::create_dir_all(&folder)?;
    let listed = acp::probe_models(&claude_launch(), folder, MODEL_LIST_LIMIT).await?;
    Ok(listed
        .into_iter()
        .map(|model| AgentModel {
            id: model.value,
            name: model.name,
            description: model.description,
        })
        .collect())
}

/// The one running sign-in, so it can be cancelled and a second one cannot start.
#[derive(Debug, Default)]
pub struct SignInControl {
    running: Mutex<Option<Arc<Notify>>>,
}

/// The user's Claude account: signed in (who and which plan), signed out, or Claude Code not installed.
#[tauri::command]
pub async fn claude_account() -> AppResult<ClaudeAccount> {
    Ok(claude_account::status(claude_account::claude_program().as_deref()).await)
}

/// Signs in with the user's own account: runs `claude auth login`, which opens the browser. Returns the
/// account when the user finished or cancelled. baddy never sees a password or token.
#[tauri::command]
pub async fn claude_sign_in(
    control: State<'_, SignInControl>,
    method: SignInMethod,
) -> AppResult<ClaudeAccount> {
    let program = claude_account::claude_program()
        .ok_or_else(|| AppError::NotFound("Claude Code is not installed".into()))?;
    let cancel = Arc::new(Notify::new());
    {
        let mut running = control
            .running
            .lock()
            .map_err(|_| AppError::Internal("sign-in lock poisoned".into()))?;
        if running.is_some() {
            return Err(AppError::Conflict(
                "a sign-in is already waiting in the browser".into(),
            ));
        }
        *running = Some(cancel.clone());
    }
    let result = claude_account::sign_in(&program, method, cancel, SIGN_IN_LIMIT).await;
    if let Ok(mut running) = control.running.lock() {
        *running = None;
    }
    result?;
    Ok(claude_account::status(Some(&program)).await)
}

/// Stops a sign-in that is waiting for the browser.
#[tauri::command]
pub fn cancel_claude_sign_in(control: State<'_, SignInControl>) -> AppResult<()> {
    let running = control
        .running
        .lock()
        .map_err(|_| AppError::Internal("sign-in lock poisoned".into()))?;
    if let Some(cancel) = running.as_ref() {
        cancel.notify_one();
    }
    Ok(())
}

/// Signs the user out of Claude Code on this computer (`claude auth logout`).
#[tauri::command]
pub async fn claude_sign_out() -> AppResult<ClaudeAccount> {
    let program = claude_account::claude_program()
        .ok_or_else(|| AppError::NotFound("Claude Code is not installed".into()))?;
    claude_account::sign_out(&program).await?;
    Ok(claude_account::status(Some(&program)).await)
}

/// The Claude agent through its ACP adapter, pinned to the version this was written against. `npx` runs it
/// (downloading it the first time); the adapter needs Node 22 or newer and uses the user's own Claude login.
pub fn claude_launch() -> LaunchSpec {
    let dirs = search_dirs();
    let npx = find_executable("npx", &dirs)
        .map_or_else(|| "npx".to_owned(), |path| path.display().to_string());
    // The adapter starts `node` and the Claude CLI: give it the same search path as baddy's own lookups.
    let env = std::env::join_paths(&dirs)
        .ok()
        .and_then(|path| path.into_string().ok())
        .map(|path| [("PATH".to_owned(), path)].into())
        .unwrap_or_default();
    LaunchSpec {
        command: npx,
        args: vec![
            "-y".into(),
            "@agentclientprotocol/claude-agent-acp@0.115.1".into(),
        ],
        env,
    }
}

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

#[cfg(test)]
mod tests {
    use super::*;

    fn request(agent_id: &str, model_id: &str, message: &str) -> AgentMessage {
        AgentMessage {
            workspace_id: "w1".into(),
            project_path: "/tmp/project".into(),
            agent_id: agent_id.into(),
            model_id: model_id.into(),
            mode_id: "default".into(),
            message: message.into(),
        }
    }

    #[test]
    fn catalog_agents_have_unique_ids_and_a_default_model() {
        let catalog = agent_catalog();
        let mut ids: Vec<&str> = catalog.iter().map(|agent| agent.id.as_str()).collect();
        ids.sort_unstable();
        ids.dedup();
        assert_eq!(ids.len(), catalog.len());
        assert!(
            catalog
                .iter()
                .all(|agent| !agent.models.is_empty() && !agent.modes.is_empty())
        );
    }

    #[test]
    fn agents_serialize_in_camel_case() {
        let json = serde_json::to_value(agent_catalog()).unwrap();
        assert_eq!(json[0]["id"], "claude-code");
        assert_eq!(json[0]["models"][0]["id"], "default");
        assert_eq!(json[0]["models"][0]["name"], "Default");
        assert_eq!(json[0]["modes"][0]["id"], "default");
    }

    #[test]
    fn message_deserializes_from_camel_case() {
        let json = serde_json::json!({ "workspaceId": "w1", "projectPath": "/p", "agentId": "claude-code", "modelId": "default", "modeId": "plan", "message": "hi" });
        let message: AgentMessage = serde_json::from_value(json).unwrap();
        assert_eq!(message.agent_id, "claude-code");
        assert_eq!(message.model_id, "default");
        assert_eq!(message.mode_id, "plan");
    }

    #[test]
    fn validation_rejects_unknown_agents_models_and_blank_messages() {
        let catalog = agent_catalog();
        assert_eq!(
            validate_message(&catalog, &request("nope", "default", "hi"))
                .unwrap_err()
                .kind(),
            "notFound"
        );
        assert_eq!(
            validate_message(&catalog, &request("claude-code", "no pe", "hi"))
                .unwrap_err()
                .kind(),
            "notFound"
        );
        assert_eq!(
            validate_message(&catalog, &request("claude-code", "default", "  \n"))
                .unwrap_err()
                .kind(),
            "invalidInput"
        );
        let mut unknown_mode = request("claude-code", "default", "hi");
        unknown_mode.mode_id = "bypassPermissions".into();
        assert_eq!(
            validate_message(&catalog, &unknown_mode)
                .unwrap_err()
                .kind(),
            "notFound"
        );
        assert!(validate_message(&catalog, &request("claude-code", "opus", "Fix it")).is_ok());
        assert!(
            validate_message(&catalog, &request("claude-code", "claude-opus-5", "Fix it")).is_ok()
        );
        assert_eq!(
            validate_message(&catalog, &request("claude-code", "", "hi"))
                .unwrap_err()
                .kind(),
            "notFound"
        );
    }
}

#[cfg(test)]
mod launch_tests {
    use super::*;

    #[test]
    fn claude_runs_through_a_pinned_adapter_package() {
        let launch = claude_launch();
        assert!(launch.command.ends_with("npx"));
        let package = launch
            .args
            .iter()
            .find(|arg| !arg.starts_with('-'))
            .unwrap();
        assert!(
            package.starts_with("@agentclientprotocol/claude-agent-acp@"),
            "{package}"
        );
    }
}
