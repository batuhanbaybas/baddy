//! The language servers that are running, by session id. A session is one server process for one project
//! folder; the webview starts it when it first needs it and stops it when it is done.

use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::sync::atomic::{AtomicU64, Ordering};

use super::catalog::LanguageServer;
use super::process::{EventSink, ServerProcess};
use crate::error::{AppError, AppResult};

#[derive(Default)]
pub struct LspSessions {
    next_id: AtomicU64,
    running: Mutex<HashMap<u64, ServerProcess>>,
}

impl LspSessions {
    /// Starts the server in `root`; returns the session id used by `send` and `stop`.
    pub fn start(
        &self,
        root: &Path,
        server: &LanguageServer,
        program: PathBuf,
        sink: EventSink,
    ) -> AppResult<u64> {
        let process = ServerProcess::spawn(root, server, program, sink)?;
        let id = self.next_id.fetch_add(1, Ordering::Relaxed) + 1;
        self.lock()?.insert(id, process);
        Ok(id)
    }

    /// Passes a JSON message to the session's server.
    pub fn send(&self, id: u64, message: String) -> AppResult<()> {
        self.lock()?
            .get(&id)
            .ok_or_else(|| AppError::NotFound(format!("language server session {id}")))?
            .send(message)
    }

    /// Stops the session's server (dropping it kills the process). Unknown ids are fine: it may have ended already.
    pub fn stop(&self, id: u64) -> AppResult<()> {
        self.lock()?.remove(&id);
        Ok(())
    }

    fn lock(&self) -> AppResult<std::sync::MutexGuard<'_, HashMap<u64, ServerProcess>>> {
        self.running
            .lock()
            .map_err(|_| AppError::Internal("language server list is unavailable".into()))
    }
}
