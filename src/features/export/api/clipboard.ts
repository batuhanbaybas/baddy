import { call } from "@/lib/tauri";

/** Puts text on the system clipboard (Rust `copy_to_clipboard`); call it from a user action only. */
export function copyText(text: string): Promise<null> {
  return call<null>("copy_to_clipboard", { text });
}
