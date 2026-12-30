//! The native menu bar: Tauri's default menus plus **Close Project** in the File menu (like JetBrains' IDEs).
//! Choosing it tells the webview, which goes back to the welcome screen; nothing on disk changes.

use tauri::menu::{Menu, MenuEvent, MenuItem, PredefinedMenuItem, Submenu};
use tauri::{AppHandle, Emitter, EventTarget, Manager, Runtime};

const CLOSE_PROJECT_ID: &str = "close-project";
/// The event the webview listens for (see `src/lib/tauri/events.ts`).
pub const CLOSE_PROJECT_EVENT: &str = "menu-close-project";

pub fn build<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<Menu<R>> {
    let menu = Menu::default(app)?;
    let close_project = MenuItem::with_id(
        app,
        CLOSE_PROJECT_ID,
        "Close Project",
        true,
        Some("CmdOrCtrl+Shift+W"),
    )?;
    let file = menu
        .items()?
        .into_iter()
        .filter_map(|item| item.as_submenu().cloned())
        .find(|submenu| submenu.text().is_ok_and(|text| text == "File"));
    match file {
        Some(file) => prepend_with_separator(app, &file, &close_project)?,
        None => {
            let file = Submenu::with_items(app, "File", true, &[&close_project])?;
            menu.append(&file)?;
        }
    }
    Ok(menu)
}

/// Puts the item at the top of the File menu, followed by a separator.
fn prepend_with_separator<R: Runtime>(
    app: &AppHandle<R>,
    file: &Submenu<R>,
    item: &MenuItem<R>,
) -> tauri::Result<()> {
    file.prepend(item)?;
    file.insert(&PredefinedMenuItem::separator(app)?, 1)
}

pub fn on_event<R: Runtime>(app: &AppHandle<R>, event: MenuEvent) {
    if event.id() == CLOSE_PROJECT_ID {
        // Only the window the user is in. A failed emit only means the webview is gone.
        for (label, window) in app.webview_windows() {
            if window.is_focused().unwrap_or(false) {
                let _ = app.emit_to(EventTarget::webview_window(label), CLOSE_PROJECT_EVENT, ());
            }
        }
    }
}
