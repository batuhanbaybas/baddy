//! Coding agents the user can send instructions and review feedback to (Claude Code, Cursor, Codex...).
//!
//! The frontend only talks to these commands, so real agent support (detecting installed CLIs,
//! spawning them, streaming output) is added here without changing the UI.
//! Shapes match `src/shared/types/agent.ts` field by field.

use serde::{Deserialize, Serialize};

use crate::error::{AppError, AppResult};

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentModel {
    /// Value passed to the agent (e.g. a CLI `--model` alias).
    pub id: String,
    /// Label shown in the UI.
    pub name: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Agent {
    pub id: String,
    pub name: String,
    /// Never empty; the first model is the agent's default.
    pub models: Vec<AgentModel>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentMessage {
    pub agent_id: String,
    pub model_id: String,
    pub message: String,
}

fn model(id: &str, name: &str) -> AgentModel {
    AgentModel {
        id: id.into(),
        name: name.into(),
    }
}

fn agent(id: &str, name: &str, models: Vec<AgentModel>) -> Agent {
    Agent {
        id: id.into(),
        name: name.into(),
        models,
    }
}

/// The agents baddy knows about. Static for now; later this becomes detection of installed agents.
pub fn agent_catalog() -> Vec<Agent> {
    vec![
        agent(
            "claude-code",
            "Claude Code",
            vec![
                model("default", "Default"),
                model("opus", "Opus"),
                model("sonnet", "Sonnet"),
                model("haiku", "Haiku"),
            ],
        ),
        agent("cursor", "Cursor", vec![model("default", "Default")]),
        agent("codex", "Codex", vec![model("default", "Default")]),
    ]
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
    if request.message.trim().is_empty() {
        return Err(AppError::InvalidInput("the message is empty".into()));
    }
    Ok(())
}

#[tauri::command]
pub fn list_agents() -> AppResult<Vec<Agent>> {
    Ok(agent_catalog())
}

#[tauri::command]
pub fn send_agent_message(request: AgentMessage) -> AppResult<()> {
    let catalog = agent_catalog();
    validate_message(&catalog, &request)?;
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
        assert!(catalog.iter().all(|agent| !agent.models.is_empty()));
    }

    #[test]
    fn agents_serialize_in_camel_case() {
        let json = serde_json::to_value(agent_catalog()).unwrap();
        assert_eq!(json[0]["id"], "claude-code");
        assert_eq!(json[0]["models"][0]["id"], "default");
        assert_eq!(json[0]["models"][0]["name"], "Default");
    }

    #[test]
    fn message_deserializes_from_camel_case() {
        let json = serde_json::json!({ "agentId": "codex", "modelId": "default", "message": "hi" });
        let message: AgentMessage = serde_json::from_value(json).unwrap();
        assert_eq!(message.agent_id, "codex");
        assert_eq!(message.model_id, "default");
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
            validate_message(&catalog, &request("codex", "opus", "hi"))
                .unwrap_err()
                .kind(),
            "notFound"
        );
        assert_eq!(
            validate_message(&catalog, &request("codex", "default", "  \n"))
                .unwrap_err()
                .kind(),
            "invalidInput"
        );
        assert!(validate_message(&catalog, &request("claude-code", "opus", "Fix it")).is_ok());
    }

    #[test]
    fn sending_is_not_supported_yet() {
        let err = send_agent_message(request("claude-code", "sonnet", "Fix it")).unwrap_err();
        assert_eq!(err.kind(), "unsupported");
        assert_eq!(
            err.to_string(),
            "Not supported yet: sending messages to Claude Code"
        );
    }
}
