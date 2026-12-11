import { agentActivity, type AgentWorkState } from "@/features/agent/lib/activity";
import { emptyConversation, type Conversation } from "@/features/agent/lib/conversation";

/** One chat with the agent. A workspace can have several; each one has its own agent session. */
export type Chat = {
  id: string;
  title: string;
  createdAt: string;
  conversation: Conversation;
};

/** The chats of one workspace, oldest first, and the one that is shown. */
export type WorkspaceChats = { chats: Chat[]; activeId: string | null };

export const emptyChats: WorkspaceChats = { chats: [], activeId: null };

export const DEFAULT_CHAT_TITLE = "New chat";
const MAX_TITLE_LENGTH = 40;

export function newChat(id: string, createdAt: string): Chat {
  return { id, title: DEFAULT_CHAT_TITLE, createdAt, conversation: emptyConversation };
}

/** A short title from the first message: its first line, cut at a word when it is long. */
export function titleFromMessage(text: string): string {
  const line = text.trim().split("\n")[0]?.trim() ?? "";
  if (line.length === 0) return DEFAULT_CHAT_TITLE;
  if (line.length <= MAX_TITLE_LENGTH) return line;
  const cut = line.slice(0, MAX_TITLE_LENGTH);
  const space = cut.lastIndexOf(" ");
  return `${(space > MAX_TITLE_LENGTH / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

export function activeChat(workspace: WorkspaceChats): Chat | undefined {
  return workspace.chats.find((chat) => chat.id === workspace.activeId);
}

/** Adds a chat and shows it. */
export function addChat(workspace: WorkspaceChats, chat: Chat): WorkspaceChats {
  return { chats: [...workspace.chats, chat], activeId: chat.id };
}

/** Shows a chat; an unknown id changes nothing. */
export function selectChat(workspace: WorkspaceChats, id: string): WorkspaceChats {
  return workspace.chats.some((chat) => chat.id === id) ? { ...workspace, activeId: id } : workspace;
}

/**
 * Shows another chat. The chat that was shown is dropped when it never got a message, so leaving a blank "New chat"
 * behind never piles up rows in the list.
 */
export function switchChat(workspace: WorkspaceChats, id: string): WorkspaceChats {
  if (id === workspace.activeId || !workspace.chats.some((chat) => chat.id === id)) return workspace;
  const left = activeChat(workspace);
  const chats =
    left?.conversation.entries.length === 0 ? workspace.chats.filter((chat) => chat.id !== left.id) : workspace.chats;
  return { chats, activeId: id };
}

/** Removes a chat. When it was the shown one, its neighbour (the previous, else the next) is shown. */
export function removeChat(workspace: WorkspaceChats, id: string): WorkspaceChats {
  const index = workspace.chats.findIndex((chat) => chat.id === id);
  if (index === -1) return workspace;
  const chats = workspace.chats.filter((chat) => chat.id !== id);
  if (workspace.activeId !== id) return { ...workspace, chats };
  return { chats, activeId: (chats[index - 1] ?? chats[index])?.id ?? null };
}

export function renameChat(workspace: WorkspaceChats, id: string, title: string): WorkspaceChats {
  const clean = title.trim();
  if (clean.length === 0) return workspace;
  return {
    ...workspace,
    chats: workspace.chats.map((chat) => (chat.id === id ? { ...chat, title: clean } : chat)),
  };
}

/** Changes one chat's conversation. */
export function updateConversation(
  workspace: WorkspaceChats,
  id: string,
  change: (conversation: Conversation) => Conversation,
): WorkspaceChats {
  return {
    ...workspace,
    chats: workspace.chats.map((chat) =>
      chat.id === id ? { ...chat, conversation: change(chat.conversation) } : chat,
    ),
  };
}

const rank: Record<AgentWorkState, number> = { idle: 0, working: 1, asking: 2 };

/** What the agent is doing in the workspace: the most urgent state of any of its chats. */
export function workspaceActivity(workspace: WorkspaceChats): AgentWorkState {
  return workspace.chats.reduce<AgentWorkState>((worst, chat) => {
    const state = agentActivity(chat.conversation);
    return rank[state] > rank[worst] ? state : worst;
  }, "idle");
}

/** The activity of every workspace that has chats. */
export function activitiesOf(byWorkspace: Readonly<Record<string, WorkspaceChats>>): Record<string, AgentWorkState> {
  return Object.fromEntries(Object.entries(byWorkspace).map(([id, workspace]) => [id, workspaceActivity(workspace)]));
}

/**
 * Why no new chat can be started right now, or `null` when one can: a chat that has no messages yet is already a
 * blank page, so a second one would only add an empty row.
 */
export function newChatBlockedReason(workspace: WorkspaceChats): string | null {
  const shown = activeChat(workspace);
  return shown === undefined || shown.conversation.entries.length === 0
    ? "This chat is still empty. Send a message first, then start a new chat."
    : null;
}
