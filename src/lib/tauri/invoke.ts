import { invoke, isTauri, type InvokeArgs } from "@tauri-apps/api/core";
import { toAppError } from "./error";

/**
 * The single entry point for every Tauri command call.
 * Normalizes errors to `AppError`; features' `api/` folders build on it.
 */
export async function call<T>(command: string, args?: InvokeArgs): Promise<T> {
  try {
    return await invoke<T>(command, args);
  } catch (error: unknown) {
    throw toAppError(error);
  }
}

/** Whether the UI runs inside the Tauri desktop app (false in a plain browser via `yarn dev`). */
export function isDesktopApp(): boolean {
  return isTauri();
}
