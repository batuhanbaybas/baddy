//! The agents baddy can talk to and the messages it sends them: the built-in catalog, the shapes shared with the
//! frontend (they match `src/shared/types/agent.ts` field by field) and the validation of a message. Pure
//! logic, no process or UI; the Tauri commands are in `commands/agent.rs` and `commands/conversation.rs`.

use serde::{Deserialize, Serialize};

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
