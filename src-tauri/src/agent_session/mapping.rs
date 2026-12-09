//! Turns what the agent sends over ACP into [`AgentEvent`]s (pure; nothing here talks to the agent).

use agent_client_protocol::v1::schema::{
    ContentBlock, PermissionOptionKind, PlanEntryStatus, SessionUpdate, StopReason,
    ToolCallContent, ToolCallStatus, ToolCallUpdate, ToolKind,
};

use super::events::{AgentEvent, PlanItem, ToolOutput};

fn tool_kind(kind: ToolKind) -> &'static str {
    match kind {
        ToolKind::Read => "read",
        ToolKind::Edit => "edit",
        ToolKind::Delete => "delete",
        ToolKind::Move => "move",
        ToolKind::Search => "search",
        ToolKind::Execute => "execute",
        ToolKind::Think => "think",
        ToolKind::Fetch => "fetch",
        ToolKind::SwitchMode => "switchMode",
        _ => "other",
    }
}

fn tool_status(status: ToolCallStatus) -> &'static str {
    match status {
        ToolCallStatus::Pending => "pending",
        ToolCallStatus::InProgress => "inProgress",
        ToolCallStatus::Completed => "completed",
        ToolCallStatus::Failed => "failed",
        _ => "pending",
    }
}

fn tool_outputs(content: &[ToolCallContent]) -> Vec<ToolOutput> {
    content
        .iter()
        .filter_map(|item| match item {
            ToolCallContent::Content(content) => match &content.content {
                ContentBlock::Text(text) if !text.text.is_empty() => Some(ToolOutput::Text {
                    text: text.text.clone(),
                }),
                _ => None,
            },
            ToolCallContent::Diff(diff) => Some(ToolOutput::Diff {
                path: diff.path.display().to_string(),
                old_text: diff.old_text.clone(),
                new_text: diff.new_text.clone(),
            }),
            _ => None,
        })
        .collect()
}

fn chunk_text(content: &ContentBlock) -> Option<String> {
    match content {
        ContentBlock::Text(text) if !text.text.is_empty() => Some(text.text.clone()),
        _ => None,
    }
}

/// What the UI shows for one `session/update`; updates it has no use for (commands, usage...) are dropped.
pub fn map_update(update: &SessionUpdate) -> Option<AgentEvent> {
    match update {
        SessionUpdate::AgentMessageChunk(chunk) => {
            chunk_text(&chunk.content).map(|text| AgentEvent::Message {
                message_id: chunk.message_id.as_ref().map(|id| id.0.to_string()),
                text,
            })
        }
        SessionUpdate::AgentThoughtChunk(chunk) => {
            chunk_text(&chunk.content).map(|text| AgentEvent::Thought {
                message_id: chunk.message_id.as_ref().map(|id| id.0.to_string()),
                text,
            })
        }
        SessionUpdate::ToolCall(call) => Some(AgentEvent::ToolCall {
            id: call.tool_call_id.0.to_string(),
            title: call.title.clone(),
            kind: tool_kind(call.kind).into(),
            status: tool_status(call.status).into(),
            content: tool_outputs(&call.content),
        }),
        SessionUpdate::ToolCallUpdate(update) => Some(tool_update(update)),
        SessionUpdate::Plan(plan) => Some(AgentEvent::Plan {
            entries: plan
                .entries
                .iter()
                .map(|entry| PlanItem {
                    content: entry.content.clone(),
                    status: match entry.status {
                        PlanEntryStatus::InProgress => "inProgress",
                        PlanEntryStatus::Completed => "completed",
                        _ => "pending",
                    }
                    .into(),
                })
                .collect(),
        }),
        _ => None,
    }
}

fn tool_update(update: &ToolCallUpdate) -> AgentEvent {
    let fields = &update.fields;
    AgentEvent::ToolUpdate {
        id: update.tool_call_id.0.to_string(),
        title: fields.title.clone(),
        kind: fields.kind.map(|kind| tool_kind(kind).into()),
        status: fields.status.map(|status| tool_status(status).into()),
        content: fields.content.as_deref().map(tool_outputs),
    }
}

pub(super) fn option_kind(kind: PermissionOptionKind) -> &'static str {
    match kind {
        PermissionOptionKind::AllowOnce => "allowOnce",
        PermissionOptionKind::AllowAlways => "allowAlways",
        PermissionOptionKind::RejectOnce => "rejectOnce",
        PermissionOptionKind::RejectAlways => "rejectAlways",
        _ => "rejectOnce",
    }
}

pub(super) fn stop_reason(reason: StopReason) -> &'static str {
    match reason {
        StopReason::EndTurn => "endTurn",
        StopReason::MaxTokens => "maxTokens",
        StopReason::MaxTurnRequests => "maxTurnRequests",
        StopReason::Refusal => "refusal",
        StopReason::Cancelled => "cancelled",
        _ => "endTurn",
    }
}
