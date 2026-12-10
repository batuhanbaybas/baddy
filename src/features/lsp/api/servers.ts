import { Channel } from "@tauri-apps/api/core";
import { call } from "@/lib/tauri";
import type { LanguageServer, LanguageServerEntry, LanguageServerEvent } from "@/shared/types";

/** Every known language server with whether it is turned on and installed (`list_language_servers`). */
export function listLanguageServers(): Promise<LanguageServerEntry[]> {
  return call<LanguageServerEntry[]>("list_language_servers");
}

/** Saves which servers are on and the ones the user added; returns the list that applies. */
export function saveLanguageServerSettings(
  enabled: string[],
  custom: LanguageServer[],
): Promise<LanguageServerEntry[]> {
  return call<LanguageServerEntry[]>("save_language_server_settings", { enabled, custom });
}

/**
 * Starts a server (by id) in a project folder. What it says arrives through `onEvent`; resolves with the session id
 * for `sendLanguageServerMessage` and `stopLanguageServer`. Rust refuses servers that are off or not installed.
 */
export function startLanguageServer(
  projectPath: string,
  serverId: string,
  onEvent: (event: LanguageServerEvent) => void,
): Promise<number> {
  const channel = new Channel<LanguageServerEvent>();
  channel.onmessage = onEvent;
  return call<number>("start_language_server", { projectPath, serverId, onEvent: channel });
}

/** One JSON message (no LSP headers) for a running server. */
export async function sendLanguageServerMessage(sessionId: number, message: string): Promise<void> {
  await call<undefined>("send_language_server_message", { sessionId, message });
}

export async function stopLanguageServer(sessionId: number): Promise<void> {
  await call<undefined>("stop_language_server", { sessionId });
}
