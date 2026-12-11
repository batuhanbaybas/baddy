//! The shapes shared with the frontend (`src/shared/types/agent.ts`), field by field.

use serde::{Deserialize, Serialize};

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
    /// The chat this message belongs to; one agent session per chat (a workspace can have several).
    pub chat_id: String,
    /// The project folder the agent works in; must be a registered project root.
    pub project_path: String,
    pub agent_id: String,
    pub model_id: String,
    pub mode_id: String,
    pub message: String,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn message_deserializes_from_camel_case() {
        let json = serde_json::json!({ "chatId": "w1", "projectPath": "/p", "agentId": "claude-code", "modelId": "default", "modeId": "plan", "message": "hi" });
        let message: AgentMessage = serde_json::from_value(json).unwrap();
        assert_eq!(message.agent_id, "claude-code");
        assert_eq!(message.model_id, "default");
        assert_eq!(message.mode_id, "plan");
    }
}
