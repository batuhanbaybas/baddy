//! The system clipboard, written from Rust (`tauri-plugin-clipboard-manager`) so copying works the
//! same in every webview; the webview itself gets no clipboard permission.

use tauri::AppHandle;
use tauri_plugin_clipboard_manager::ClipboardExt;

use crate::error::{AppError, AppResult};

/// Puts `text` on the clipboard (e.g. review feedback to paste into an agent). Only called from a
/// user action in the UI.
#[tauri::command]
pub fn copy_to_clipboard(app: AppHandle, text: String) -> AppResult<()> {
    app.clipboard()
        .write_text(text)
        .map_err(|error| AppError::Internal(format!("Could not write to the clipboard: {error}")))
}
