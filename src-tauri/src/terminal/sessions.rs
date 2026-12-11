//! The running shells, keyed by terminal id (the workspace id).

use std::collections::HashMap;
use std::io::{Read, Write};
use std::path::Path;
use std::sync::Mutex;

use portable_pty::{Child, CommandBuilder, MasterPty, PtySize, native_pty_system};

use super::chunker::Utf8Chunker;
use super::shell::shell_program;
use crate::error::{AppError, AppResult};

struct Session {
    master: Box<dyn MasterPty + Send>,
    writer: Box<dyn Write + Send>,
    child: Box<dyn Child + Send + Sync>,
}

/// Managed state: every open terminal. Closing one (or starting another with the same id) stops its shell.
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

impl TerminalSessions {
    /// Starts the user's shell in `cwd`. `on_text` gets what it prints, `on_exit` runs once when it ends.
    pub fn open(
        &self,
        id: &str,
        cwd: &Path,
        cols: u16,
        rows: u16,
        on_text: impl Fn(String) + Send + 'static,
        on_exit: impl FnOnce() + Send + 'static,
    ) -> AppResult<()> {
        self.close(id);
        let pair = native_pty_system()
            .openpty(size(cols, rows))
            .map_err(internal)?;
        let mut command =
            CommandBuilder::new(shell_program(std::env::var("SHELL").ok().as_deref()));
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
        std::thread::spawn(move || {
            let mut chunker = Utf8Chunker::default();
            let mut buffer = [0u8; 8192];
            while let Ok(read) = reader.read(&mut buffer) {
                if read == 0 {
                    break;
                }
                let text = chunker.push(&buffer[..read]);
                if !text.is_empty() {
                    on_text(text);
                }
            }
            on_exit();
        });
        self.lock()?.insert(
            id.to_string(),
            Session {
                master: pair.master,
                writer,
                child,
            },
        );
        Ok(())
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

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::mpsc;
    use std::time::Duration;

    #[test]
    fn accepts_only_plain_ids() {
        assert!(valid_terminal_id("ws-1_a"));
        assert!(!valid_terminal_id(""));
        assert!(!valid_terminal_id("../x"));
    }

    #[cfg(unix)]
    #[test]
    fn runs_a_command_in_the_folder_and_reports_its_exit() {
        let dir = tempfile::tempdir().unwrap();
        let sessions = TerminalSessions::default();
        let (text_tx, text_rx) = mpsc::channel();
        let (exit_tx, exit_rx) = mpsc::channel();
        sessions
            .open(
                "t",
                dir.path(),
                80,
                24,
                move |text| {
                    let _ = text_tx.send(text);
                },
                move || {
                    let _ = exit_tx.send(());
                },
            )
            .unwrap();
        sessions.write("t", "pwd; exit\n").unwrap();
        exit_rx
            .recv_timeout(Duration::from_secs(10))
            .expect("the shell ends");
        let printed: String = text_rx.try_iter().collect();
        let folder = dir
            .path()
            .file_name()
            .unwrap()
            .to_string_lossy()
            .to_string();
        assert!(printed.contains(&folder), "output was: {printed}");
    }

    #[test]
    fn refuses_input_for_an_unknown_terminal() {
        assert!(TerminalSessions::default().write("nope", "ls\n").is_err());
    }
}
