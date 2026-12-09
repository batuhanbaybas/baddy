//! A stand-in ACP agent written in Python, for the conversation tests.

use std::collections::BTreeMap;

use crate::acp::LaunchSpec;

/// A stand-in agent that speaks ACP: it reports the mode, model and text it was given, streams a message and a
/// tool call, asks for permission and says what the user decided. The prompt "wait" waits for `session/cancel`.
pub(super) const FAKE_AGENT: &str = r#"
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

pub(super) fn python(script: &str) -> LaunchSpec {
    LaunchSpec {
        command: "python3".into(),
        args: vec!["-c".into(), script.into()],
        env: BTreeMap::new(),
    }
}
