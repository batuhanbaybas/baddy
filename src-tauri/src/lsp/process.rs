//! One running language server: its process, a queue for what the webview sends and a task that reads what
//! the server says. Both directions carry whole JSON messages; baddy adds and strips the LSP headers only.

use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::sync::{Arc, Mutex};

use serde::Serialize;
use tokio::io::{AsyncWriteExt, BufReader};
use tokio::process::Command;
use tokio::sync::mpsc;
use tokio::task::JoinHandle;

use super::catalog::LanguageServer;
use super::framing::{encode, read_message};
use crate::error::{AppError, AppResult};

/// What the webview hears from a server (`LanguageServerEvent` in src/shared/types/lsp.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum LspEvent {
    /// One JSON message from the server.
    Message { json: String },
    /// The server stopped (it crashed, or was never able to start); `message` says why when it is known.
    Exited { message: String },
}

pub type EventSink = Arc<dyn Fn(LspEvent) + Send + Sync>;

/// How much of the server's own output is kept to explain a crash.
const STDERR_TAIL_BYTES: usize = 2000;

pub struct ServerProcess {
    writer: mpsc::UnboundedSender<String>,
    tasks: Vec<JoinHandle<()>>,
}

impl ServerProcess {
    /// Starts `program` with the server's arguments in the project folder. Messages from the server go to `sink`.
    pub fn spawn(
        root: &Path,
        server: &LanguageServer,
        program: PathBuf,
        sink: EventSink,
    ) -> AppResult<Self> {
        let mut child = Command::new(program)
            .args(&server.args)
            .current_dir(root)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .kill_on_drop(true)
            .spawn()
            .map_err(|error| {
                AppError::Internal(format!("could not start {}: {error}", server.name))
            })?;
        let (Some(mut stdin), Some(stdout), Some(stderr)) =
            (child.stdin.take(), child.stdout.take(), child.stderr.take())
        else {
            return Err(AppError::Internal("the server has no stdio".into()));
        };

        let (writer, mut queue) = mpsc::unbounded_channel::<String>();
        let write_task = tokio::spawn(async move {
            while let Some(message) = queue.recv().await {
                if stdin.write_all(&encode(&message)).await.is_err() || stdin.flush().await.is_err()
                {
                    break;
                }
            }
        });

        let tail = Arc::new(Mutex::new(String::new()));
        let tail_for_task = Arc::clone(&tail);
        let stderr_task = tokio::spawn(async move {
            use tokio::io::AsyncReadExt;
            let mut stderr = stderr;
            let mut buffer = [0u8; 1024];
            while let Ok(read) = stderr.read(&mut buffer).await {
                if read == 0 {
                    break;
                }
                if let Ok(mut text) = tail_for_task.lock() {
                    text.push_str(&String::from_utf8_lossy(&buffer[..read]));
                    let excess = text.len().saturating_sub(STDERR_TAIL_BYTES);
                    if excess > 0 {
                        let cut = (excess..=text.len())
                            .find(|&at| text.is_char_boundary(at))
                            .unwrap_or(0);
                        text.drain(..cut);
                    }
                }
            }
        });

        let name = server.name.clone();
        // The reader owns the child: aborting this task drops it, and `kill_on_drop` stops the server.
        let read_task = tokio::spawn(async move {
            let mut reader = BufReader::new(stdout);
            while let Ok(Some(json)) = read_message(&mut reader).await {
                sink(LspEvent::Message { json });
            }
            let status = child.wait().await.ok();
            let detail = tail
                .lock()
                .map(|text| text.trim().to_owned())
                .unwrap_or_default();
            let mut message = match status {
                Some(status) => format!("{name} stopped ({status})"),
                None => format!("{name} stopped"),
            };
            if !detail.is_empty() {
                message.push_str(": ");
                message.push_str(&detail);
            }
            sink(LspEvent::Exited { message });
        });

        Ok(Self {
            writer,
            tasks: vec![write_task, stderr_task, read_task],
        })
    }

    /// Queues a JSON message for the server.
    pub fn send(&self, message: String) -> AppResult<()> {
        self.writer
            .send(message)
            .map_err(|_| AppError::Internal("the language server has stopped".into()))
    }
}

impl Drop for ServerProcess {
    fn drop(&mut self) {
        for task in &self.tasks {
            task.abort();
        }
    }
}
