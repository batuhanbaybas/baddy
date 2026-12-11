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

/// How the user connects an agent to their own account (`Connection` in src/shared/types/agent.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum Connection {
    /// baddy signs in through the Claude CLI.
    #[serde(rename_all = "camelCase")]
    Claude,
    /// The user installs the agent's CLI and signs in once in a terminal.
    #[serde(rename_all = "camelCase")]
    Terminal {
        install: String,
        sign_in: String,
        docs_url: String,
        /// baddy can run the CLI's browser sign-in (a button on the Agents page).
        can_sign_in: bool,
        /// baddy can ask the CLI whether the user is signed in.
        can_check: bool,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Agent {
    pub id: String,
    pub name: String,
    /// Who makes it ("Anthropic").
    pub maker: String,
    pub connection: Connection,
    /// The program that runs it was found on this computer. Set by `list_agents`; `false` in the catalog.
    pub installed: bool,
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn message_deserializes_from_camel_case() {
        let json = serde_json::json!({ "workspaceId": "w1", "projectPath": "/p", "agentId": "claude-code", "modelId": "default", "modeId": "plan", "message": "hi" });
        let message: AgentMessage = serde_json::from_value(json).unwrap();
        assert_eq!(message.agent_id, "claude-code");
        assert_eq!(message.model_id, "default");
        assert_eq!(message.mode_id, "plan");
    }
}
