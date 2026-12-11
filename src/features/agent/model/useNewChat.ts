import { useChatActions } from "@/features/agent/model/chats";

/** Starts a new chat in the workspace (the keyboard shortcut); nothing happens without a workspace. */
export function useNewChat(workspaceId: string | null): () => void {
  const { create } = useChatActions();
  return () => {
    if (workspaceId !== null) create(workspaceId);
  };
}
