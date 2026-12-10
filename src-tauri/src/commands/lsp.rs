//! Language servers: the list for Settings, saving the user's choices, and starting, talking to and stopping one
//! server. The webview names a server by id; the command to run comes only from the saved settings or a preset.

use std::path::PathBuf;
use std::sync::Arc;

use tauri::ipc::Channel;
use tauri::{AppHandle, Manager, State};

use super::project::registered_root;
use crate::error::{AppError, AppResult};
use crate::executables::{find_executable, search_dirs};
use crate::lsp::{
    EventSink, LspEvent, LspSessions, LspSettingsFile, ServerEntry, entries, read_settings,
    write_settings,
};
use crate::persistence::FORMAT_VERSION;
use crate::projects::ProjectRegistry;

fn settings_path(app: &AppHandle) -> AppResult<PathBuf> {
    let folder = app
        .path()
        .app_data_dir()
        .map_err(|error| AppError::Internal(error.to_string()))?;
    Ok(folder.join("language_servers.json"))
}

/// Every known language server with whether it is turned on and installed.
#[tauri::command]
pub async fn list_language_servers(app: AppHandle) -> AppResult<Vec<ServerEntry>> {
    Ok(entries(
        &read_settings(&settings_path(&app)?)?,
        &search_dirs(),
    ))
}

/// Saves which servers are turned on and the ones the user added; the list that applies is returned.
#[tauri::command]
pub async fn save_language_server_settings(
    app: AppHandle,
    enabled: Vec<String>,
    custom: Vec<crate::lsp::LanguageServer>,
) -> AppResult<Vec<ServerEntry>> {
    let path = settings_path(&app)?;
    let settings = LspSettingsFile {
        version: FORMAT_VERSION,
        enabled,
        custom,
    };
    write_settings(&path, &settings)?;
    Ok(entries(&read_settings(&path)?, &search_dirs()))
}

/// Starts the server `server_id` in the project folder and streams what it says to `on_event`. Returns the
/// session id for `send_language_server_message` and `stop_language_server`. Refuses a server the user has not
/// turned on, or one that is not installed.
#[tauri::command]
pub async fn start_language_server(
    app: AppHandle,
    registry: State<'_, ProjectRegistry>,
    sessions: State<'_, LspSessions>,
    project_path: String,
    server_id: String,
    on_event: Channel<LspEvent>,
) -> AppResult<u64> {
    let root = registered_root(&registry, &project_path)?;
    let dirs = search_dirs();
    let entry = entries(&read_settings(&settings_path(&app)?)?, &dirs)
        .into_iter()
        .find(|entry| entry.server.id == server_id)
        .ok_or_else(|| AppError::NotFound(format!("language server {server_id}")))?;
    if !entry.enabled {
        return Err(AppError::InvalidInput(format!(
            "{} is turned off (Settings, Language servers)",
            entry.server.name
        )));
    }
    let program = find_executable(&entry.server.command, &dirs).ok_or_else(|| {
        let hint = entry
            .server
            .install_hint
            .as_deref()
            .unwrap_or("install it first");
        AppError::NotFound(format!("{} was not found ({hint})", entry.server.command))
    })?;
    let sink: EventSink = Arc::new(move |event| {
        // A closed channel means the window went away; the server is stopped by its session then.
        let _ = on_event.send(event);
    });
    sessions.start(&root, &entry.server, program, sink)
}

/// Passes one JSON message (without LSP headers) to a running server.
#[tauri::command]
pub fn send_language_server_message(
    sessions: State<'_, LspSessions>,
    session_id: u64,
    message: String,
) -> AppResult<()> {
    sessions.send(session_id, message)
}

/// Stops a server; a session that already ended is fine.
#[tauri::command]
pub fn stop_language_server(sessions: State<'_, LspSessions>, session_id: u64) -> AppResult<()> {
    sessions.stop(session_id)
}
