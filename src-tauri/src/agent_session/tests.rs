//! The whole conversation flow against a stand-in ACP agent written in Python.

use std::collections::BTreeMap;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use std::time::Duration;

use super::events::ToolOutput;
use super::*;
use crate::acp::LaunchSpec;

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
