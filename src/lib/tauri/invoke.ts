import { invoke, type InvokeArgs } from "@tauri-apps/api/core";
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
