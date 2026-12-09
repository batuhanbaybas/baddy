//! Running a conversation with the agent: one long-lived ACP session per workspace.
//!
//! The first message of a workspace starts the agent (a subprocess) and opens a session in the project folder;
//! later messages reuse it, so the agent keeps its context. While a turn runs, what the agent does is streamed
//! to the UI as [`AgentEvent`]s, and every permission the agent asks for waits for the user's answer. The agent
//! edits files itself (baddy offers no file-system or terminal capability), so the user's decision on each
//! permission request is what keeps baddy a review tool. Nothing here writes user files.

use std::collections::HashMap;
use std::path::PathBuf;
use std::pin::pin;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};

use agent_client_protocol::schema::ProtocolVersion;
use agent_client_protocol::v1::ConnectionTo;
use agent_client_protocol::v1::schema::{
    CancelNotification, ContentBlock, InitializeRequest, NewSessionRequest, PermissionOptionKind,
    PlanEntryStatus, PromptRequest, RequestPermissionOutcome, RequestPermissionRequest,
    RequestPermissionResponse, SelectedPermissionOutcome, SessionConfigKind,
    SessionConfigOptionCategory, SessionConfigOptionValue, SessionConfigSelectOptions, SessionId,
    SessionNotification, SessionUpdate, SetSessionConfigOptionRequest, SetSessionModeRequest,
    StopReason, TextContent, ToolCallContent, ToolCallStatus, ToolCallUpdate, ToolKind,
};
use agent_client_protocol::{Agent, Client};
use serde::Serialize;
use tokio::sync::{Notify, mpsc, oneshot};

use crate::acp::{LaunchSpec, agent_for};
use crate::error::{AppError, AppResult};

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
    pub text: String,
    pub mode_id: String,
    pub model_id: String,
}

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

fn option_kind(kind: PermissionOptionKind) -> &'static str {
    match kind {
        PermissionOptionKind::AllowOnce => "allowOnce",
        PermissionOptionKind::AllowAlways => "allowAlways",
        PermissionOptionKind::RejectOnce => "rejectOnce",
        PermissionOptionKind::RejectAlways => "rejectAlways",
        _ => "rejectOnce",
    }
}

fn stop_reason(reason: StopReason) -> &'static str {
    match reason {
        StopReason::EndTurn => "endTurn",
        StopReason::MaxTokens => "maxTokens",
        StopReason::MaxTurnRequests => "maxTurnRequests",
        StopReason::Refusal => "refusal",
        StopReason::Cancelled => "cancelled",
        _ => "endTurn",
    }
}

/// State shared between the session task and the commands that answer or cancel.
#[derive(Default)]
struct Shared {
    sink: Mutex<Option<EventSink>>,
    /// Permission requests waiting for the user; the answer is the chosen option id, `None` = cancelled.
    pending: Mutex<HashMap<String, oneshot::Sender<Option<String>>>>,
    next_request: AtomicU64,
    cancel: Notify,
    turn_active: AtomicBool,
}

impl Shared {
    fn emit(&self, event: AgentEvent) -> bool {
        let sink = self.sink.lock().ok().and_then(|guard| guard.clone());
        sink.is_some_and(|sink| {
            sink(event);
            true
        })
    }

    fn cancel_pending(&self) {
        if let Ok(mut pending) = self.pending.lock() {
            for (_, answer) in pending.drain() {
                let _ = answer.send(None);
            }
        }
    }
}

struct Command {
    turn: Turn,
    sink: EventSink,
    reply: oneshot::Sender<AppResult<TurnResult>>,
}

struct SessionHandle {
    project_path: PathBuf,
    commands: mpsc::Sender<Command>,
    shared: Arc<Shared>,
}

/// The conversations of every workspace, by workspace id.
pub struct AgentSessions {
    launch: LaunchSpec,
    sessions: Mutex<HashMap<String, SessionHandle>>,
}

impl AgentSessions {
    pub fn new(launch: LaunchSpec) -> Self {
        Self {
            launch,
            sessions: Mutex::new(HashMap::new()),
        }
    }

    fn lock(&self) -> AppResult<std::sync::MutexGuard<'_, HashMap<String, SessionHandle>>> {
        self.sessions
            .lock()
            .map_err(|_| AppError::Internal("agent sessions lock poisoned".into()))
    }

    fn handle_for(
        &self,
        workspace_id: &str,
        project_path: &PathBuf,
    ) -> AppResult<(mpsc::Sender<Command>, Arc<Shared>)> {
        let mut sessions = self.lock()?;
        if let Some(handle) = sessions.get(workspace_id)
            && handle.project_path == *project_path
            && !handle.commands.is_closed()
        {
            return Ok((handle.commands.clone(), handle.shared.clone()));
        }
        // A new workspace, another project folder or a finished session: start a fresh one. The old handle is
        // dropped here, which ends its task and stops its agent process.
        let shared = Arc::new(Shared::default());
        let (commands, receiver) = mpsc::channel(8);
        tokio::spawn(run_session(
            self.launch.clone(),
            project_path.clone(),
            shared.clone(),
            receiver,
        ));
        sessions.insert(
            workspace_id.to_owned(),
            SessionHandle {
                project_path: project_path.clone(),
                commands: commands.clone(),
                shared: shared.clone(),
            },
        );
        Ok((commands, shared))
    }

    /// Sends one message and waits for the turn to end, streaming events to `sink` meanwhile.
    pub async fn send(
        &self,
        workspace_id: &str,
        project_path: PathBuf,
        turn: Turn,
        sink: EventSink,
    ) -> AppResult<TurnResult> {
        let (commands, shared) = self.handle_for(workspace_id, &project_path)?;
        let (reply, answer) = oneshot::channel();
        commands
            .send(Command { turn, sink, reply })
            .await
            .map_err(|_| AppError::Internal("the agent stopped; send the message again".into()))?;
        let result = answer
            .await
            .unwrap_or_else(|_| Err(AppError::Internal("the agent stopped unexpectedly".into())));
        if result.is_err() {
            // The session is over (it failed to start or died); the next message starts a new one.
            self.forget(workspace_id, &shared);
        }
        result
    }

    fn forget(&self, workspace_id: &str, shared: &Arc<Shared>) {
        if let Ok(mut sessions) = self.sessions.lock()
            && sessions
                .get(workspace_id)
                .is_some_and(|handle| Arc::ptr_eq(&handle.shared, shared))
        {
            sessions.remove(workspace_id);
        }
    }

    /// The user's answer to a permission request: the chosen option, or `None` to refuse the whole thing.
    pub fn answer_permission(
        &self,
        workspace_id: &str,
        request_id: &str,
        option_id: Option<String>,
    ) -> AppResult<()> {
        let shared = self
            .lock()?
            .get(workspace_id)
            .map(|handle| handle.shared.clone());
        let answer = shared
            .and_then(|shared| {
                shared
                    .pending
                    .lock()
                    .ok()
                    .and_then(|mut pending| pending.remove(request_id))
            })
            .ok_or_else(|| AppError::NotFound(format!("permission request '{request_id}'")))?;
        let _ = answer.send(option_id);
        Ok(())
    }

    /// Asks the agent to stop the turn that is running; no effect when none is.
    pub fn cancel(&self, workspace_id: &str) -> AppResult<()> {
        if let Some(handle) = self.lock()?.get(workspace_id)
            && handle.shared.turn_active.load(Ordering::SeqCst)
        {
            handle.shared.cancel.notify_one();
        }
        Ok(())
    }

    /// Ends the workspace's conversation: the agent stops and the next message starts from scratch.
    pub fn reset(&self, workspace_id: &str) -> AppResult<()> {
        if let Some(handle) = self.lock()?.remove(workspace_id) {
            handle.shared.cancel_pending();
        }
        Ok(())
    }
}

/// The value of the model option that matches `model_id` (an alias such as `opus`), if the agent has one.
fn model_choice(
    options: &[agent_client_protocol::v1::schema::SessionConfigOption],
    model_id: &str,
) -> Option<(String, String)> {
    let wanted = model_id.to_lowercase();
    let option = options
        .iter()
        .find(|option| option.category == Some(SessionConfigOptionCategory::Model))?;
    let SessionConfigKind::Select(select) = &option.kind else {
        return None;
    };
    let choices: Vec<_> = match &select.options {
        SessionConfigSelectOptions::Ungrouped(list) => list.iter().collect(),
        SessionConfigSelectOptions::Grouped(groups) => groups
            .iter()
            .flat_map(|group| group.options.iter())
            .collect(),
        _ => return None,
    };
    let exact = choices
        .iter()
        .find(|choice| choice.value.0.to_lowercase() == wanted);
    let partial = choices.iter().find(|choice| {
        choice.value.0.to_lowercase().contains(&wanted)
            || choice.name.to_lowercase().contains(&wanted)
    });
    exact
        .or(partial)
        .map(|choice| (option.id.0.to_string(), choice.value.0.to_string()))
}

fn failure(error: &agent_client_protocol::Error) -> AppError {
    AppError::Internal(format!("the agent reported an error: {error}"))
}

/// The task behind one session: starts the agent, opens the session, then serves turns until the handle is dropped.
async fn run_session(
    launch: LaunchSpec,
    cwd: PathBuf,
    shared: Arc<Shared>,
    commands: mpsc::Receiver<Command>,
) {
    let commands = Arc::new(tokio::sync::Mutex::new(commands));
    let for_loop = commands.clone();
    let for_notifications = shared.clone();
    let for_permissions = shared.clone();
    let for_turns = shared.clone();
    let setup_failed = Arc::new(Mutex::new(None::<AppError>));
    let report = setup_failed.clone();

    let outcome = Client
        .v1()
        .on_receive_notification(
            async move |notification: SessionNotification, _cx| {
                if let Some(event) = map_update(&notification.update) {
                    for_notifications.emit(event);
                }
                Ok(())
            },
            agent_client_protocol::on_receive_notification!(),
        )
        .on_receive_request(
            async move |request: RequestPermissionRequest, responder, cx| {
                let shared = for_permissions.clone();
                let id = format!("perm-{}", shared.next_request.fetch_add(1, Ordering::SeqCst));
                let (answer, wait) = oneshot::channel();
                if let Ok(mut pending) = shared.pending.lock() {
                    pending.insert(id.clone(), answer);
                }
                let asked = shared.emit(AgentEvent::Permission {
                    request_id: id.clone(),
                    tool_call_id: request.tool_call.tool_call_id.0.to_string(),
                    title: request.tool_call.fields.title.clone(),
                    options: request
                        .options
                        .iter()
                        .map(|option| PermissionChoice {
                            option_id: option.option_id.0.to_string(),
                            name: option.name.clone(),
                            kind: option_kind(option.kind).into(),
                        })
                        .collect(),
                });
                if !asked {
                    // Nobody is listening (no turn is running): refuse rather than wait forever.
                    if let Ok(mut pending) = shared.pending.lock() {
                        pending.remove(&id);
                    }
                    return responder.respond(RequestPermissionResponse::new(RequestPermissionOutcome::Cancelled));
                }
                // The user may take minutes: wait outside the dispatch loop, which must keep running.
                cx.spawn(async move {
                    let chosen = wait.await.ok().flatten();
                    let outcome = match chosen {
                        // Only an option the agent offered can be chosen.
                        Some(option_id) if request.options.iter().any(|option| option.option_id.0.as_ref() == option_id) => {
                            RequestPermissionOutcome::Selected(SelectedPermissionOutcome::new(option_id))
                        }
                        _ => RequestPermissionOutcome::Cancelled,
                    };
                    responder.respond(RequestPermissionResponse::new(outcome))
                })
            },
            agent_client_protocol::on_receive_request!(),
        )
        .connect_with(agent_for(&launch), |connection: ConnectionTo<Agent>| async move {
            let shared = for_turns;
            let mut commands = for_loop.lock().await;
            // baddy offers the agent no file-system or terminal capability: the agent edits files with its own
            // tools, each one gated by a permission request the user answers.
            let setup = async {
                connection
                    .send_request(InitializeRequest::new(ProtocolVersion::V1))
                    .block_task()
                    .await
                    .map_err(|error| failure(&error))?;
                connection
                    .send_request(NewSessionRequest::new(cwd.clone()))
                    .block_task()
                    .await
                    .map_err(|error| failure(&error))
            };
            let session = match setup.await {
                Ok(session) => session,
                Err(error) => {
                    if let Ok(mut slot) = report.lock() {
                        *slot = Some(error);
                    }
                    // Answer the message that started this session, then end it.
                    if let Some(command) = commands.recv().await {
                        let message = report.lock().ok().and_then(|mut slot| slot.take());
                        let _ = command.reply.send(Err(message.unwrap_or_else(|| AppError::Internal("the agent did not start".into()))));
                    }
                    return Ok(());
                }
            };
            let session_id: SessionId = session.session_id.clone();
            let mut applied_mode: Option<String> = None;
            let mut applied_model: Option<String> = None;

            while let Some(command) = commands.recv().await {
                *shared.sink.lock().map_err(|_| agent_client_protocol::Error::internal_error())? = Some(command.sink.clone());
                shared.turn_active.store(true, Ordering::SeqCst);
                let result: AppResult<TurnResult> = async {
                    if applied_mode.as_deref() != Some(command.turn.mode_id.as_str()) {
                        connection
                            .send_request(SetSessionModeRequest::new(session_id.clone(), command.turn.mode_id.clone()))
                            .block_task()
                            .await
                            .map_err(|error| failure(&error))?;
                        applied_mode = Some(command.turn.mode_id.clone());
                    }
                    if applied_model.as_deref() != Some(command.turn.model_id.as_str()) {
                        // Models are optional: an agent without a matching choice keeps its own default.
                        if let Some((config_id, value)) = session
                            .config_options
                            .as_deref()
                            .and_then(|options| model_choice(options, &command.turn.model_id))
                        {
                            connection
                                .send_request(SetSessionConfigOptionRequest::new(
                                    session_id.clone(),
                                    config_id,
                                    SessionConfigOptionValue::value_id(value),
                                ))
                                .block_task()
                                .await
                                .map_err(|error| failure(&error))?;
                        }
                        applied_model = Some(command.turn.model_id.clone());
                    }
                    let prompt = connection
                        .send_request(PromptRequest::new(
                            session_id.clone(),
                            vec![ContentBlock::Text(TextContent::new(command.turn.text.clone()))],
                        ))
                        .block_task();
                    let mut prompt = pin!(prompt);
                    let response = loop {
                        tokio::select! {
                            response = &mut prompt => break response,
                            () = shared.cancel.notified() => {
                                // Refuse what the agent is waiting on, then ask it to stop; it still answers the prompt.
                                shared.cancel_pending();
                                connection
                                    .send_notification(CancelNotification::new(session_id.clone()))
                                    .map_err(|error| failure(&error))?;
                            }
                        }
                    };
                    let response = response.map_err(|error| failure(&error))?;
                    Ok(TurnResult { stop_reason: stop_reason(response.stop_reason).into() })
                }
                .await;
                shared.turn_active.store(false, Ordering::SeqCst);
                shared.cancel_pending();
                if let Ok(mut sink) = shared.sink.lock() {
                    *sink = None;
                }
                let failed = result.is_err();
                let _ = command.reply.send(result);
                if failed {
                    break;
                }
            }
            Ok(())
        })
        .await;

    if let Err(error) = outcome {
        // The agent process ended or the connection broke: tell whoever is still waiting.
        let message = setup_failed
            .lock()
            .ok()
            .and_then(|mut slot| slot.take())
            .unwrap_or_else(|| AppError::Internal(format!("the agent stopped: {error}")));
        if let Some(command) = commands.lock().await.recv().await {
            let _ = command.reply.send(Err(message));
        }
    }
}

#[cfg(test)]
mod tests {
    use std::collections::BTreeMap;
    use std::time::Duration;

    use super::*;

    /// A stand-in agent that speaks ACP: it reports the mode, model and text it was given, streams a message and a
    /// tool call, asks for permission and says what the user decided. The prompt "wait" waits for `session/cancel`.
    const FAKE_AGENT: &str = r#"
import json, sys

def send(message):
    print(json.dumps({"jsonrpc": "2.0", **message}), flush=True)

def update(update):
    send({"method": "session/update", "params": {"sessionId": "s1", "update": update}})

mode = model = None
turn = 0
options = [{"id": "model", "name": "Model", "category": "model", "type": "select", "currentValue": "default",
            "options": [{"value": "default", "name": "Default"}, {"value": "claude-opus-4", "name": "Opus"}]}]
for line in sys.stdin:
    request = json.loads(line)
    method, rid = request.get("method"), request.get("id")
    if method == "initialize":
        send({"id": rid, "result": {"protocolVersion": 1, "agentCapabilities": {}}})
    elif method == "session/new":
        send({"id": rid, "result": {"sessionId": "s1", "configOptions": options}})
    elif method == "session/set_mode":
        mode = request["params"]["modeId"]
        send({"id": rid, "result": {}})
    elif method == "session/set_config_option":
        model = request["params"]["value"]
        send({"id": rid, "result": {"configOptions": options}})
    elif method == "session/prompt":
        turn += 1
        text = request["params"]["prompt"][0]["text"]
        if text == "wait":
            update({"sessionUpdate": "agent_message_chunk", "content": {"type": "text", "text": "waiting"}})
            for later in sys.stdin:
                if json.loads(later).get("method") == "session/cancel":
                    break
            send({"id": rid, "result": {"stopReason": "cancelled"}})
            continue
        update({"sessionUpdate": "agent_message_chunk", "messageId": "m1",
                "content": {"type": "text", "text": f"turn={turn} mode={mode} model={model} text={text} "}})
        update({"sessionUpdate": "tool_call", "toolCallId": "t1", "title": "Edit a.rs", "kind": "edit", "status": "pending"})
        send({"id": "p1", "method": "session/request_permission", "params": {
            "sessionId": "s1", "toolCall": {"toolCallId": "t1", "title": "Edit a.rs"},
            "options": [{"optionId": "allow", "name": "Allow", "kind": "allow_once"},
                        {"optionId": "deny", "name": "Deny", "kind": "reject_once"}]}})
        outcome = None
        for later in sys.stdin:
            reply = json.loads(later)
            if reply.get("id") == "p1":
                outcome = reply["result"]["outcome"]
                break
        decision = outcome.get("optionId") if outcome.get("outcome") == "selected" else "cancelled"
        update({"sessionUpdate": "tool_call_update", "toolCallId": "t1", "status": "completed" if decision == "allow" else "failed",
                "content": [{"type": "diff", "path": "/a.rs", "oldText": "a", "newText": "b"}]})
        update({"sessionUpdate": "agent_message_chunk", "content": {"type": "text", "text": f"decision={decision}"}})
        send({"id": rid, "result": {"stopReason": "end_turn"}})
"#;

    fn python(script: &str) -> LaunchSpec {
        LaunchSpec {
            command: "python3".into(),
            args: vec!["-c".into(), script.into()],
            env: BTreeMap::new(),
        }
    }

    fn turn(text: &str, mode: &str, model: &str) -> Turn {
        Turn {
            text: text.into(),
            mode_id: mode.into(),
            model_id: model.into(),
        }
    }

    /// Collects events; answers permission requests with `answer` (an option id, or `None` to refuse).
    fn sink(
        sessions: &Arc<AgentSessions>,
        answer: Option<&'static str>,
    ) -> (EventSink, Arc<Mutex<Vec<AgentEvent>>>) {
        let events = Arc::new(Mutex::new(Vec::new()));
        let log = events.clone();
        let sessions = sessions.clone();
        let sink: EventSink = Arc::new(move |event| {
            if let AgentEvent::Permission { request_id, .. } = &event {
                sessions
                    .answer_permission("w1", request_id, answer.map(str::to_owned))
                    .unwrap();
            }
            log.lock().unwrap().push(event);
        });
        (sink, events)
    }

    fn texts(events: &[AgentEvent]) -> String {
        events
            .iter()
            .filter_map(|event| match event {
                AgentEvent::Message { text, .. } => Some(text.as_str()),
                _ => None,
            })
            .collect()
    }

    #[tokio::test]
    async fn a_turn_streams_events_and_waits_for_the_permission_answer() {
        let sessions = Arc::new(AgentSessions::new(python(FAKE_AGENT)));
        let (sink, events) = sink(&sessions, Some("allow"));
        let result = sessions
            .send(
                "w1",
                PathBuf::from("/tmp"),
                turn("Fix it", "plan", "opus"),
                sink,
            )
            .await
            .unwrap();
        assert_eq!(result.stop_reason, "endTurn");
        let events = events.lock().unwrap();
        assert_eq!(
            texts(&events),
            "turn=1 mode=plan model=claude-opus-4 text=Fix it decision=allow"
        );
        assert!(events.iter().any(|event| matches!(event, AgentEvent::ToolCall { id, kind, .. } if id == "t1" && kind == "edit")));
        let permission = events.iter().find_map(|event| match event {
            AgentEvent::Permission { options, title, .. } => Some((options.len(), title.clone())),
            _ => None,
        });
        assert_eq!(permission, Some((2, Some("Edit a.rs".into()))));
        assert!(events.iter().any(|event| matches!(
            event,
            AgentEvent::ToolUpdate { status: Some(status), content: Some(content), .. }
                if status == "completed" && matches!(content.as_slice(), [ToolOutput::Diff { new_text, .. }] if new_text == "b")
        )));
    }

    #[tokio::test]
    async fn refusing_a_permission_tells_the_agent() {
        let sessions = Arc::new(AgentSessions::new(python(FAKE_AGENT)));
        let (sink, events) = sink(&sessions, None);
        sessions
            .send(
                "w1",
                PathBuf::from("/tmp"),
                turn("Fix it", "default", "default"),
                sink,
            )
            .await
            .unwrap();
        assert!(texts(&events.lock().unwrap()).ends_with("decision=cancelled"));
    }

    #[tokio::test]
    async fn later_messages_reuse_the_session_and_apply_changed_settings() {
        let sessions = Arc::new(AgentSessions::new(python(FAKE_AGENT)));
        let (first, _) = sink(&sessions, Some("allow"));
        sessions
            .send(
                "w1",
                PathBuf::from("/tmp"),
                turn("one", "default", "default"),
                first,
            )
            .await
            .unwrap();
        let (second, events) = sink(&sessions, Some("allow"));
        sessions
            .send(
                "w1",
                PathBuf::from("/tmp"),
                turn("two", "acceptEdits", "opus"),
                second,
            )
            .await
            .unwrap();
        assert_eq!(
            texts(&events.lock().unwrap()),
            "turn=2 mode=acceptEdits model=claude-opus-4 text=two decision=allow"
        );
    }

    #[tokio::test]
    async fn a_running_turn_can_be_cancelled() {
        let sessions = Arc::new(AgentSessions::new(python(FAKE_AGENT)));
        let events = Arc::new(Mutex::new(Vec::new()));
        let log = events.clone();
        let canceller = sessions.clone();
        let sink: EventSink = Arc::new(move |event| {
            log.lock().unwrap().push(event);
            canceller.cancel("w1").unwrap();
        });
        let result = tokio::time::timeout(
            Duration::from_secs(30),
            sessions.send(
                "w1",
                PathBuf::from("/tmp"),
                turn("wait", "default", "default"),
                sink,
            ),
        )
        .await
        .expect("the cancel did not end the turn")
        .unwrap();
        assert_eq!(result.stop_reason, "cancelled");
    }

    #[tokio::test]
    async fn answering_an_unknown_request_is_an_error() {
        let sessions = AgentSessions::new(python(FAKE_AGENT));
        assert_eq!(
            sessions
                .answer_permission("w1", "perm-9", None)
                .unwrap_err()
                .kind(),
            "notFound"
        );
    }

    #[tokio::test]
    async fn an_agent_that_does_not_start_is_an_error_and_the_next_message_tries_again() {
        let sessions = Arc::new(AgentSessions::new(python("import sys; sys.exit(3)")));
        for _ in 0..2 {
            let (sink, _) = sink(&sessions, None);
            let result = tokio::time::timeout(
                Duration::from_secs(30),
                sessions.send(
                    "w1",
                    PathBuf::from("/tmp"),
                    turn("hi", "default", "default"),
                    sink,
                ),
            )
            .await
            .expect("a failed start must not hang");
            assert!(result.is_err());
        }
    }

    #[test]
    fn model_choice_matches_an_alias_by_value_or_name() {
        use agent_client_protocol::v1::schema::{SessionConfigOption, SessionConfigSelectOption};
        let option = SessionConfigOption::select(
            "model",
            "Model",
            "default",
            vec![
                SessionConfigSelectOption::new("default", "Default"),
                SessionConfigSelectOption::new("claude-opus-4", "Claude Opus"),
            ],
        )
        .category(SessionConfigOptionCategory::Model);
        assert_eq!(
            model_choice(std::slice::from_ref(&option), "opus"),
            Some(("model".into(), "claude-opus-4".into()))
        );
        assert_eq!(
            model_choice(std::slice::from_ref(&option), "default"),
            Some(("model".into(), "default".into()))
        );
        assert_eq!(model_choice(std::slice::from_ref(&option), "haiku"), None);
        assert_eq!(model_choice(&[], "opus"), None);
    }
}
