import { invoke, type InvokeArgs } from "@tauri-apps/api/core";
import { toAppError } from "./error";

/**
 * Tüm Tauri command çağrılarının geçtiği tek nokta.
 * Hataları `AppError`'a normalize eder; feature'ların `api/` klasörleri bunu kullanır.
 */
export async function call<T>(command: string, args?: InvokeArgs): Promise<T> {
  try {
    return await invoke<T>(command, args);
  } catch (error: unknown) {
    throw toAppError(error);
  }
}
