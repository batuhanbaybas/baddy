import { Channel } from "@tauri-apps/api/core";
import { call } from "@/lib/tauri";

/** What the shell does (mirrors Rust's `TerminalEvent`). */
export type TerminalEvent = { kind: "output"; text: string } | { kind: "exited" };

/**
 * Shows a workspace's terminal (`open_terminal`): starts the user's shell in the project folder, or, when one is
 * already running for this id, shows it again. Either way `onEvent` first gets what it printed so far, then what
 * comes next.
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

/** The panel stopped showing the terminal; the shell keeps running and its output is kept for the next `openTerminal`. */
export function detachTerminal(id: string): Promise<void> {
  return call<undefined>("detach_terminal", { id });
}

/** Stops the terminal's shell. */
export function closeTerminal(id: string): Promise<void> {
  return call<undefined>("close_terminal", { id });
}
