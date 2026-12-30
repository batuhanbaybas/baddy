//! What a conversation turn is made of: the events streamed to the UI, the result of a turn and the sink they go to.

use std::sync::Arc;

use serde::Serialize;

/// Something the agent did or asked, as the UI shows it (`AgentEvent` in src/shared/types/agent.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum AgentEvent {
    #[serde(rename_all = "camelCase")]
    Message {
        message_id: Option<String>,
        text: String,
    },
    #[serde(rename_all = "camelCase")]
    Thought {
        message_id: Option<String>,
        text: String,
    },
    #[serde(rename_all = "camelCase")]
    ToolCall {
        id: String,
        title: String,
        kind: String,
        status: String,
        content: Vec<ToolOutput>,
    },
    #[serde(rename_all = "camelCase")]
    ToolUpdate {
        id: String,
        title: Option<String>,
        kind: Option<String>,
        status: Option<String>,
        content: Option<Vec<ToolOutput>>,
    },
    Plan {
        entries: Vec<PlanItem>,
    },
    /// The agent waits for the user to allow or refuse something; answered with `answer_agent_permission`.
    #[serde(rename_all = "camelCase")]
    Permission {
        request_id: String,
        tool_call_id: String,
        title: Option<String>,
        options: Vec<PermissionChoice>,
    },
}

/// What a tool call produced that is worth showing.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum ToolOutput {
    Text {
        text: String,
    },
    #[serde(rename_all = "camelCase")]
    Diff {
        path: String,
        old_text: Option<String>,
        new_text: String,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct PlanItem {
    pub content: String,
    pub status: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PermissionChoice {
    pub option_id: String,
    pub name: String,
    /// `allowOnce`, `allowAlways`, `rejectOnce` or `rejectAlways`.
    pub kind: String,
}

/// How a turn ended (`TurnResult` in src/shared/types/agent.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TurnResult {
    /// `endTurn`, `maxTokens`, `maxTurnRequests`, `refusal` or `cancelled`.
    pub stop_reason: String,
}

/// Where events go; a Tauri channel in the app, a plain queue in tests.
pub type EventSink = Arc<dyn Fn(AgentEvent) + Send + Sync>;

/// What one turn needs.
#[derive(Debug, Clone)]
pub struct Turn {
    /// Added to the agent's instructions when this turn starts a session; a running session keeps its own.
    pub instructions: Option<String>,
    pub text: String,
    pub mode_id: String,
    pub model_id: String,
}
