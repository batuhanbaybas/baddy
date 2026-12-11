import { listen } from "@tauri-apps/api/event";
import { isDesktopApp } from "./invoke";

/**
 * Calls `handler` when the user picks File → Close Project in the native menu. Returns the function that stops
 * listening. Outside the desktop app (a plain browser) there is no menu, so nothing is listened to.
 */
export function onCloseProjectMenu(handler: () => void): () => void {
  if (!isDesktopApp()) return () => undefined;
  const stopped = listen("menu-close-project", handler);
  return () => {
    void stopped.then((unlisten) => {
      unlisten();
    });
  };
}
