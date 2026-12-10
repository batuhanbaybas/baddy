//! The whole path against a stand-in server written in Python: baddy starts it, passes a message in and
//! gets the framed answer out, and reports when it ends.

use std::sync::{Arc, Mutex};
use std::time::Duration;

use super::catalog::{LanguageServer, ServerLanguage};
use super::process::{EventSink, LspEvent};
use super::sessions::LspSessions;

const FAKE_SERVER: &str = r#"
import sys, json
def read():
    length = None
    while True:
        line = sys.stdin.buffer.readline()
        if not line:
            return None
        line = line.decode().strip()
        if not line:
            break
        name, _, value = line.partition(":")
        if name.lower() == "content-length":
            length = int(value)
    return sys.stdin.buffer.read(length).decode()
def write(text):
    data = text.encode()
    sys.stdout.buffer.write(b"Content-Length: %d\r\n\r\n" % len(data) + data)
    sys.stdout.buffer.flush()
while True:
    message = read()
    if message is None or message == "exit":
        sys.stderr.write("bye")
        sys.exit(3)
    write(json.dumps({"echo": json.loads(message)}))  # ASCII-escaped on purpose
"#;

fn server() -> LanguageServer {
    LanguageServer {
        id: "fake".into(),
        name: "Fake".into(),
        command: "python3".into(),
        args: vec!["-c".into(), FAKE_SERVER.into()],
        languages: vec![ServerLanguage {
            id: "fake".into(),
            extensions: vec!["fk".into()],
        }],
        install_hint: None,
    }
}

async fn wait_for(events: &Arc<Mutex<Vec<LspEvent>>>, count: usize) -> Vec<LspEvent> {
    for _ in 0..200 {
        if let Some(seen) = events.lock().ok().filter(|seen| seen.len() >= count) {
            return seen.clone();
        }
        tokio::time::sleep(Duration::from_millis(25)).await;
    }
    panic!("expected {count} events, got {:?}", events.lock().unwrap());
}

#[tokio::test]
async fn messages_go_in_and_come_out_and_an_exit_is_reported() {
    let events = Arc::new(Mutex::new(Vec::new()));
    let sink: EventSink = {
        let events = Arc::clone(&events);
        Arc::new(move |event| events.lock().unwrap().push(event))
    };
    let sessions = LspSessions::default();
    let dir = tempfile::tempdir().unwrap();
    let program = which_python();
    let id = sessions
        .start(dir.path(), &server(), program, sink)
        .unwrap();

    sessions.send(id, r#"{"hello":"✓"}"#.into()).unwrap();
    let seen = wait_for(&events, 1).await;
    assert_eq!(
        seen[0],
        LspEvent::Message {
            json: r#"{"echo": {"hello": "\u2713"}}"#.into()
        }
    );

    sessions.send(id, "exit".into()).unwrap();
    let seen = wait_for(&events, 2).await;
    match &seen[1] {
        LspEvent::Exited { message } => {
            assert!(
                message.contains("Fake stopped") && message.contains("bye"),
                "{message}"
            );
        }
        other => panic!("{other:?}"),
    }
    sessions.stop(id).unwrap();
    assert_eq!(
        sessions.send(id, "{}".into()).unwrap_err().kind(),
        "notFound"
    );
}

#[tokio::test]
async fn a_missing_program_is_an_error_not_a_panic() {
    let sink: EventSink = Arc::new(|_| {});
    let dir = tempfile::tempdir().unwrap();
    let result =
        LspSessions::default().start(dir.path(), &server(), "/no/such/program".into(), sink);
    assert_eq!(result.unwrap_err().kind(), "internal");
}

fn which_python() -> std::path::PathBuf {
    crate::executables::find_executable("python3", &crate::executables::search_dirs())
        .expect("python3 is needed for this test")
}
