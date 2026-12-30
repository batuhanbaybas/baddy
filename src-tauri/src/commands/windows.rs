//! Opening projects in their own windows.

use tauri::{AppHandle, Emitter, EventTarget, Manager, State, WebviewWindow, WebviewWindowBuilder};

use crate::error::{AppError, AppResult};
use crate::windows::{Placement, ProjectWindows, WindowProject};

/// Told to a window that already shows the project when a new workspace was asked for.
const NEW_WORKSPACE_EVENT: &str = "new-workspace-requested";

fn window_error(error: tauri::Error) -> AppError {
    AppError::Internal(format!("could not open the window: {error}"))
}

/// Puts a project where it belongs. `true`: show it in the calling window. `false`: another window has it
/// (focused, or just opened).
#[tauri::command]
pub async fn open_project_window(
    app: AppHandle,
    window: WebviewWindow,
    windows: State<'_, ProjectWindows>,
    project_id: String,
    folder_path: Option<String>,
    new_workspace: bool,
) -> AppResult<bool> {
    let project = WindowProject {
        project_id,
        folder_path,
        new_workspace,
    };
    match windows.place(window.label(), project)? {
        Placement::Here => Ok(true),
        Placement::Existing(label) => {
            if let Some(other) = app.get_webview_window(&label) {
                other.set_focus().map_err(window_error)?;
                if new_workspace {
                    let target = EventTarget::webview_window(&label);
                    app.emit_to(target, NEW_WORKSPACE_EVENT, ())
                        .map_err(window_error)?;
                }
            }
            Ok(false)
        }
        Placement::New(label) => {
            // The same size and title bar as the first window.
            let mut config = app
                .config()
                .app
                .windows
                .first()
                .cloned()
                .ok_or_else(|| AppError::Internal("no window is configured".into()))?;
            config.label.clone_from(&label);
            let built = WebviewWindowBuilder::from_config(&app, &config)
                .and_then(|builder| builder.build());
            if let Err(error) = built {
                windows.release(&label)?;
                return Err(window_error(error));
            }
            Ok(false)
        }
    }
}

/// The project the calling window was given, or `None`.
#[tauri::command]
pub fn window_project(
    window: WebviewWindow,
    windows: State<'_, ProjectWindows>,
) -> AppResult<Option<WindowProject>> {
    windows.shown_in(window.label())
}

/// The calling window shows no project any more.
#[tauri::command]
pub fn release_project_window(
    window: WebviewWindow,
    windows: State<'_, ProjectWindows>,
) -> AppResult<()> {
    windows.release(window.label()).map(|_| ())
}
