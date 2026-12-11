//! The running shells, keyed by terminal id (the workspace id).

use std::collections::HashMap;
use std::io::{Read, Write};
use std::path::Path;
use std::sync::{Arc, Mutex};

use portable_pty::{Child, CommandBuilder, MasterPty, PtySize, native_pty_system};

use super::chunker::Utf8Chunker;
use super::output::Output;
use super::shell::shell_program;
use crate::error::{AppError, AppResult};

#[cfg(test)]
mod tests;

struct Session {
    master: Box<dyn MasterPty + Send>,
    writer: Box<dyn Write + Send>,
    child: Box<dyn Child + Send + Sync>,
    output: Arc<Output>,
}

/// Managed state: every shell that is running. A shell lives until `close` (or the app quits), not until the panel
/// that shows it goes away: `open` on a running terminal shows it again, `detach` only lets go of the view.
#[derive(Default)]
pub struct TerminalSessions {
    sessions: Mutex<HashMap<String, Session>>,
}

/// Ids are workspace ids: letters, digits, `-` and `_` only.
pub fn valid_terminal_id(id: &str) -> bool {
    !id.is_empty()
        && id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
}

fn internal(error: impl std::fmt::Display) -> AppError {
    AppError::Internal(format!("terminal: {error}"))
}

fn size(cols: u16, rows: u16) -> PtySize {
    PtySize {
        rows: rows.max(1),
        cols: cols.max(1),
        pixel_width: 0,
        pixel_height: 0,
    }
}

/// Starts the user's shell in `cwd`; a thread feeds what it prints into `output`.
fn spawn(cwd: &Path, cols: u16, rows: u16, output: Arc<Output>) -> AppResult<Session> {
    let pair = native_pty_system()
        .openpty(size(cols, rows))
        .map_err(internal)?;
    let mut command = CommandBuilder::new(shell_program(std::env::var("SHELL").ok().as_deref()));
    if cfg!(unix) {
        // A login shell reads the user's profile, so PATH is the one they know even when baddy was started
        // from the Dock.
        command.arg("-l");
    }
    command.cwd(cwd);
    command.env("TERM", "xterm-256color");
    let child = pair.slave.spawn_command(command).map_err(internal)?;
    drop(pair.slave);
    let mut reader = pair.master.try_clone_reader().map_err(internal)?;
    let writer = pair.master.take_writer().map_err(internal)?;
    let printed = Arc::clone(&output);
    std::thread::spawn(move || {
        let mut chunker = Utf8Chunker::default();
        let mut buffer = [0u8; 8192];
        while let Ok(read) = reader.read(&mut buffer) {
            if read == 0 {
                break;
            }
            let text = chunker.push(&buffer[..read]);
            if !text.is_empty() {
                printed.push(text);
            }
        }
        printed.finish();
    });
    Ok(Session {
        master: pair.master,
        writer,
        child,
        output,
    })
}

impl TerminalSessions {
    /// Shows the terminal `id`: starts the user's shell in `cwd` when none is running, otherwise shows the running
    /// one again at the new size. Either way `on_text` first gets what it printed so far, then what comes next;
    /// `on_exit` runs when the shell ends (at once, if it already did).
    pub fn open(
        &self,
        id: &str,
        cwd: &Path,
        cols: u16,
        rows: u16,
        on_text: impl Fn(String) + Send + 'static,
        on_exit: impl Fn() + Send + 'static,
    ) -> AppResult<()> {
        let mut sessions = self.lock()?;
        if let Some(session) = sessions.get(id) {
            // A shell that ended cannot be resized; showing its history and its end is all there is to do.
            let _ = session.master.resize(size(cols, rows));
            session.output.attach(on_text, on_exit);
            return Ok(());
        }
        let session = spawn(cwd, cols, rows, Arc::new(Output::default()))?;
        session.output.attach(on_text, on_exit);
        sessions.insert(id.to_string(), session);
        Ok(())
    }

    /// The panel stopped showing the terminal; the shell keeps running.
    pub fn detach(&self, id: &str) {
        if let Ok(sessions) = self.lock()
            && let Some(session) = sessions.get(id)
        {
            session.output.detach();
        }
    }

    /// Sends what the user typed to the shell.
    pub fn write(&self, id: &str, data: &str) -> AppResult<()> {
        let mut sessions = self.lock()?;
        let session = sessions
            .get_mut(id)
            .ok_or_else(|| AppError::NotFound(format!("terminal {id}")))?;
        session.writer.write_all(data.as_bytes())?;
        session.writer.flush()?;
        Ok(())
    }

    /// Tells the shell the panel changed size.
    pub fn resize(&self, id: &str, cols: u16, rows: u16) -> AppResult<()> {
        let sessions = self.lock()?;
        let session = sessions
            .get(id)
            .ok_or_else(|| AppError::NotFound(format!("terminal {id}")))?;
        session.master.resize(size(cols, rows)).map_err(internal)
    }

    /// Stops the shell of a terminal; an unknown id is fine.
    pub fn close(&self, id: &str) {
        let removed = self
            .lock()
            .ok()
            .and_then(|mut sessions| sessions.remove(id));
        if let Some(mut session) = removed {
            // The shell may already be gone; there is nothing more to do then.
            let _ = session.child.kill();
        }
    }

    fn lock(&self) -> AppResult<std::sync::MutexGuard<'_, HashMap<String, Session>>> {
        self.sessions
            .lock()
            .map_err(|_| internal("sessions are unavailable"))
    }
}
