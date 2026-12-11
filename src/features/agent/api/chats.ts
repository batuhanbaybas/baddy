import { call } from "@/lib/tauri";
import type { ChatsFileV1 } from "@/shared/types";

/** The saved chats of a workspace (`unknown` until `parseChatsFile` checked it); `null` if it has none yet. */
export function loadChats(projectPath: string, workspaceId: string): Promise<unknown> {
  return call<unknown>("load_chats", { projectPath, workspaceId });
}

/** Writes the chats to `<project>/.baddy/chats/<workspaceId>.json`. */
export function saveChats(projectPath: string, workspaceId: string, chats: ChatsFileV1): Promise<null> {
  return call<null>("save_chats", { projectPath, workspaceId, chats });
}
