import { Channel } from "@tauri-apps/api/core";
import { call } from "@/lib/tauri";

/** What the shell does (mirrors Rust's `TerminalEvent`). */
export type TerminalEvent = { kind: "output"; text: string } | { kind: "exited" };

/**
 * Starts the user's shell in the project folder (`open_terminal`); what it prints arrives through `onEvent`.
 * A terminal with the same id is replaced.
 */
export function openTerminal(
  id: string,
  projectPath: string,
  size: { cols: number; rows: number },
  onEvent: (event: TerminalEvent) => void,
): Promise<void> {
  const channel = new Channel<TerminalEvent>();
  channel.onmessage = onEvent;
  return call<undefined>("open_terminal", { id, projectPath, ...size, onEvent: channel });
}

/** Sends keystrokes to the shell. */
export function writeTerminal(id: string, data: string): Promise<void> {
  return call<undefined>("write_terminal", { id, data });
}

/** Tells the shell the panel's size in characters. */
export function resizeTerminal(id: string, cols: number, rows: number): Promise<void> {
  return call<undefined>("resize_terminal", { id, cols, rows });
}

/** Stops the terminal's shell. */
export function closeTerminal(id: string): Promise<void> {
  return call<undefined>("close_terminal", { id });
}
