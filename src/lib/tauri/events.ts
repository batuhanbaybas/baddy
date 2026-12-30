import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { isDesktopApp } from "./invoke";

/**
 * Calls `handler` for an event Rust sends to this window. Returns the function that stops listening. Outside the
 * desktop app (a plain browser) nothing sends events, so nothing is listened to.
 */
function onWindowEvent(name: string, handler: () => void): () => void {
  if (!isDesktopApp()) return () => undefined;
  // The window's own `listen`: the global one would also receive what is sent to other windows.
  const stopped = getCurrentWebviewWindow().listen(name, handler);
  return () => {
    void stopped.then((unlisten) => {
      unlisten();
    });
  };
}

/** The user picked File → Close Project in the native menu. */
export function onCloseProjectMenu(handler: () => void): () => void {
  return onWindowEvent("menu-close-project", handler);
}

/** Another window saved the app state. */
export function onAppStateChanged(handler: () => void): () => void {
  return onWindowEvent("app-state-changed", handler);
}

/** Another window asked this one to create a workspace in its project. */
export function onNewWorkspaceRequested(handler: () => void): () => void {
  return onWindowEvent("new-workspace-requested", handler);
}
