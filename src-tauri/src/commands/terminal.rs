//! The terminal panel: start the user's shell in a workspace's folder, send it keystrokes, resize it, stop it.
//! The user types every command themselves; nothing here runs anything on its own.

use serde::Serialize;
use tauri::State;
use tauri::ipc::Channel;

use super::project::registered_root;
use crate::error::{AppError, AppResult};
use crate::projects::ProjectRegistry;
use crate::terminal::{TerminalSessions, valid_terminal_id};

/// What the shell does, streamed to the panel.
#[derive(Clone, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum TerminalEvent {
    /// Text the shell printed.
    Output { text: String },
    /// The shell ended (the user typed `exit`, or it was stopped).
    Exited,
}

fn checked_id(id: &str) -> AppResult<()> {
    if valid_terminal_id(id) {
        Ok(())
    } else {
        Err(AppError::InvalidInput("terminal id".to_string()))
    }
}

/// Shows a workspace's terminal: starts a shell in the project folder (which must be a registered project) or, when
/// one is already running for this id, shows it again with what it printed meanwhile.
#[tauri::command]
pub async fn open_terminal(
    id: String,
    project_path: String,
    cols: u16,
    rows: u16,
    on_event: Channel<TerminalEvent>,
    registry: State<'_, ProjectRegistry>,
    sessions: State<'_, TerminalSessions>,
) -> AppResult<()> {
    checked_id(&id)?;
    let root = registered_root(&registry, &project_path)?;
    let output = on_event.clone();
    sessions.open(
        &id,
        &root,
        cols,
        rows,
        move |text| {
            let _ = output.send(TerminalEvent::Output { text });
        },
        move || {
            let _ = on_event.send(TerminalEvent::Exited);
        },
    )
}

/// Sends keystrokes to the shell.
#[tauri::command]
pub fn write_terminal(
    id: String,
    data: String,
    sessions: State<'_, TerminalSessions>,
) -> AppResult<()> {
    checked_id(&id)?;
    sessions.write(&id, &data)
}

/// Tells the shell the panel's size in characters.
#[tauri::command]
pub fn resize_terminal(
    id: String,
    cols: u16,
    rows: u16,
    sessions: State<'_, TerminalSessions>,
) -> AppResult<()> {
    checked_id(&id)?;
    sessions.resize(&id, cols, rows)
}

/// The panel stopped showing the terminal (the user left the workbench); the shell keeps running.
#[tauri::command]
pub fn detach_terminal(id: String, sessions: State<'_, TerminalSessions>) -> AppResult<()> {
    checked_id(&id)?;
    sessions.detach(&id);
    Ok(())
}

/// Stops the terminal's shell.
#[tauri::command]
pub fn close_terminal(id: String, sessions: State<'_, TerminalSessions>) -> AppResult<()> {
    checked_id(&id)?;
    sessions.close(&id);
    Ok(())
}
