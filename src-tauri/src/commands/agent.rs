//! The agent baddy sends instructions and review feedback to: Claude Code, with the user's own Claude account
//! (`claude_account.rs`). baddy provides no account; the user signs in with Anthropic and never types a
//! credential into baddy. Shapes match `src/shared/types/agent.ts` field by field.

use std::sync::{Arc, Mutex};

use serde::{Deserialize, Serialize};
use tauri::State;
use tokio::sync::Notify;

use crate::claude_account::{self, AccountState, ClaudeAccount, SIGN_IN_LIMIT, SignInMethod};
use crate::error::{AppError, AppResult};

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentModel {
    /// Value passed to the agent (e.g. a CLI `--model` alias).
    pub id: String,
    /// Label shown in the UI.
    pub name: String,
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
    pub agent_id: String,
    pub model_id: String,
    pub mode_id: String,
    pub message: String,
}

fn model(id: &str, name: &str) -> AgentModel {
    AgentModel {
        id: id.into(),
        name: name.into(),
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

/// Checks that a message targets a known agent/model and is not blank.
pub fn validate_message(catalog: &[Agent], request: &AgentMessage) -> AppResult<()> {
    let agent = catalog
        .iter()
        .find(|agent| agent.id == request.agent_id)
        .ok_or_else(|| AppError::NotFound(format!("agent '{}'", request.agent_id)))?;
    if !agent
        .models
        .iter()
        .any(|model| model.id == request.model_id)
    {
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

#[tauri::command]
pub async fn send_agent_message(request: AgentMessage) -> AppResult<()> {
    let catalog = agent_catalog();
    validate_message(&catalog, &request)?;
    let account = claude_account::status(claude_account::claude_program().as_deref()).await;
    if account.state != AccountState::SignedIn {
        return Err(AppError::InvalidInput(
            "sign in to Claude first (Agents in the left menu)".into(),
        ));
    }
    let name = catalog
        .iter()
        .find(|agent| agent.id == request.agent_id)
        .map_or("this agent", |agent| agent.name.as_str());
    Err(AppError::Unsupported(format!("sending messages to {name}")))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn request(agent_id: &str, model_id: &str, message: &str) -> AgentMessage {
        AgentMessage {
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
        let json = serde_json::json!({ "agentId": "claude-code", "modelId": "default", "modeId": "plan", "message": "hi" });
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
            validate_message(&catalog, &request("claude-code", "nope", "hi"))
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
    }
}
