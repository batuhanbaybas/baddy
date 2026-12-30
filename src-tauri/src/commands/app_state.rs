//! Saving and restoring the app state. Every window shares one file, so a save merges and tells the others.

use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use tauri::{AppHandle, Emitter, EventTarget, Manager, State, WebviewWindow};

use crate::error::{AppError, AppResult};
use crate::persistence::{AppStateFile, merge_app_state, read_app_state, write_app_state};
use crate::projects::ProjectRegistry;

/// Told to the other windows after the file changed (see `src/lib/tauri/events.ts`).
const CHANGED_EVENT: &str = "app-state-changed";

/// Makes read, merge and write one step across windows.
#[derive(Default)]
pub struct StateLock(Mutex<()>);

fn state_path(app: &AppHandle) -> AppResult<PathBuf> {
    let folder = app
        .path()
        .app_data_dir()
        .map_err(|error| AppError::Internal(error.to_string()))?;
    Ok(folder.join("state.json"))
}

/// The saved projects, workspaces and open files, or `None` on a first run. Every saved project folder
/// that still exists is registered again, which is what allows reading inside it after a restart.
#[tauri::command]
pub async fn load_app_state(
    app: AppHandle,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<Option<AppStateFile>> {
    let Some(state) = read_app_state(&state_path(&app)?)? else {
        return Ok(None);
    };
    for folder in state
        .projects
        .iter()
        .filter_map(|project| project.folder.as_ref())
    {
        // A folder that was moved or deleted stays in the list; its files report `notFound`.
        if let Ok(root) = Path::new(&folder.path).canonicalize()
            && root.is_dir()
        {
            registry.register(root)?;
        }
    }
    Ok(Some(state))
}

/// Applies the window's changes (`base` → `state`) to the saved state and returns the result. A project folder
/// is only accepted when it is registered (picked in this run) or was already in the saved file, so the webview
/// cannot grant itself access to a folder by saving it.
#[tauri::command]
pub async fn save_app_state(
    app: AppHandle,
    window: WebviewWindow,
    base: AppStateFile,
    state: AppStateFile,
    registry: State<'_, ProjectRegistry>,
    lock: State<'_, StateLock>,
) -> AppResult<AppStateFile> {
    let path = state_path(&app)?;
    let _guard = lock
        .0
        .lock()
        .map_err(|_| AppError::Internal("app state lock poisoned".into()))?;
    let saved = read_app_state(&path)?;
    let known: HashSet<&str> = saved
        .iter()
        .flat_map(|saved| &saved.projects)
        .filter_map(|project| project.folder.as_ref())
        .map(|folder| folder.path.as_str())
        .collect();
    for folder in state
        .projects
        .iter()
        .filter_map(|project| project.folder.as_ref())
    {
        let registered = Path::new(&folder.path)
            .canonicalize()
            .is_ok_and(|root| registry.is_root(&root).unwrap_or(false));
        if !registered && !known.contains(folder.path.as_str()) {
            return Err(AppError::OutsideWorkspace(folder.path.clone()));
        }
    }
    let merged = match saved.clone() {
        Some(disk) => merge_app_state(disk, &base, state),
        None => state,
    };
    if saved.as_ref() != Some(&merged) {
        write_app_state(&path, &merged)?;
        for label in app.webview_windows().keys() {
            if label != window.label() {
                // A failed emit only means that window is gone.
                let _ = app.emit_to(EventTarget::webview_window(label), CHANGED_EVENT, ());
            }
        }
    }
    Ok(merged)
}
