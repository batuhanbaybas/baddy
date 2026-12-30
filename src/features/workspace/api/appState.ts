import { call } from "@/lib/tauri";
import type { AppStateFile } from "@/features/workspace/lib/appState";

/**
 * The saved app state as Rust read it (`unknown` until `parseAppState` checked it), or `null` on a first
 * run. Loading also lets Rust read inside the saved project folders again.
 */
export function loadAppState(): Promise<unknown> {
  return call<unknown>("load_app_state");
}

/** Writes what changed from `base` to `state`, and returns the saved state with other windows' changes in it. */
export function saveAppState(base: AppStateFile, state: AppStateFile): Promise<unknown> {
  return call<unknown>("save_app_state", { base, state });
}
