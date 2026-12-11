import { create } from "zustand";
import type { AgentWorkState } from "@/features/agent/lib/activity";
import {
  activeChat,
  activitiesOf,
  addChat,
  DEFAULT_CHAT_TITLE,
  emptyChats,
  newChat,
  removeChat,
  renameChat,
  selectChat,
  switchChat,
  titleFromMessage,
  updateConversation,
  type WorkspaceChats,
} from "@/features/agent/lib/chats";
import {
  answerPermission,
  applyEvent,
  emptyConversation,
  finishTurn,
  startTurn,
  type Conversation,
} from "@/features/agent/lib/conversation";
import type { AgentEvent, TurnResult } from "@/shared/types";

type ChatsState = {
  /** The chats of every workspace; kept in memory and saved to the project's `.baddy/chats/` (`useChatsPersistence`). */
  byWorkspace: Record<string, WorkspaceChats>;
  /** The user sent a message in a chat; the chat is created first when it is new. */
  start: (workspaceId: string, chatId: string, text: string) => void;
  apply: (chatId: string, event: AgentEvent) => void;
  answer: (chatId: string, requestId: string, optionId: string | null) => void;
  finish: (chatId: string, outcome: TurnResult | { error: string }) => void;
  /** A new, empty chat (the shown one when it is already empty); returns the id of the chat to show. */
  create: (workspaceId: string) => string;
  select: (workspaceId: string, chatId: string) => void;
  remove: (workspaceId: string, chatId: string) => void;
  rename: (workspaceId: string, chatId: string, title: string) => void;
  /** Adds the chats read from disk that are not here yet. */
  mergeSaved: (workspaceId: string, saved: WorkspaceChats) => void;
};

function change(
  state: ChatsState,
  workspaceId: string,
  next: (workspace: WorkspaceChats) => WorkspaceChats,
): Pick<ChatsState, "byWorkspace"> {
  const current = state.byWorkspace[workspaceId] ?? emptyChats;
  return { byWorkspace: { ...state.byWorkspace, [workspaceId]: next(current) } };
}

/** The workspace that holds a chat (events arrive by chat id, whichever workspace is open). */
function workspaceOf(state: ChatsState, chatId: string): string | undefined {
  return Object.keys(state.byWorkspace).find((id) => state.byWorkspace[id]?.chats.some((chat) => chat.id === chatId));
}

function inChat(state: ChatsState, chatId: string, next: (conversation: Conversation) => Conversation) {
  const workspaceId = workspaceOf(state, chatId);
  return workspaceId === undefined
    ? state
    : change(state, workspaceId, (workspace) => updateConversation(workspace, chatId, next));
}

export const useChatsStore = create<ChatsState>()((set, get) => ({
  byWorkspace: {},
  start: (workspaceId, chatId, text) => {
    set((state) =>
      change(state, workspaceId, (workspace) => {
        const known = workspace.chats.some((chat) => chat.id === chatId);
        const base = known
          ? selectChat(workspace, chatId)
          : addChat(workspace, newChat(chatId, new Date().toISOString()));
        const started = updateConversation(base, chatId, (conversation) => startTurn(conversation, text));
        // The first message names the chat; a name the user chose is kept.
        return {
          ...started,
          chats: started.chats.map((chat) =>
            chat.id === chatId && chat.title === DEFAULT_CHAT_TITLE && chat.conversation.entries.length === 1
              ? { ...chat, title: titleFromMessage(text) }
              : chat,
          ),
        };
      }),
    );
  },
  apply: (chatId, event) => {
    set((state) => inChat(state, chatId, (conversation) => applyEvent(conversation, event)));
  },
  answer: (chatId, requestId, optionId) => {
    set((state) => inChat(state, chatId, (conversation) => answerPermission(conversation, requestId, optionId)));
  },
  finish: (chatId, outcome) => {
    set((state) => inChat(state, chatId, (conversation) => finishTurn(conversation, outcome)));
  },
  create: (workspaceId) => {
    const current = activeChat(get().byWorkspace[workspaceId] ?? emptyChats);
    if (current?.conversation.entries.length === 0) return current.id;
    const id = crypto.randomUUID();
    set((state) =>
      change(state, workspaceId, (workspace) => addChat(workspace, newChat(id, new Date().toISOString()))),
    );
    return id;
  },
  select: (workspaceId, chatId) => {
    set((state) => change(state, workspaceId, (workspace) => switchChat(workspace, chatId)));
  },
  remove: (workspaceId, chatId) => {
    set((state) => change(state, workspaceId, (workspace) => removeChat(workspace, chatId)));
  },
  rename: (workspaceId, chatId, title) => {
    set((state) => change(state, workspaceId, (workspace) => renameChat(workspace, chatId, title)));
  },
  mergeSaved: (workspaceId, saved) => {
    set((state) =>
      change(state, workspaceId, (workspace) => {
        const fresh = saved.chats.filter((chat) => !workspace.chats.some((known) => known.id === chat.id));
        if (fresh.length === 0) return workspace;
        // What was saved came first; chats started while it was loading follow.
        return {
          chats: [...fresh, ...workspace.chats],
          activeId: workspace.activeId ?? saved.activeId,
        };
      }),
    );
  },
}));

/** The workspace's chats (none until the first message). */
export function useWorkspaceChats(workspaceId: string | null): WorkspaceChats {
  return useChatsStore((state) => (workspaceId === null ? undefined : state.byWorkspace[workspaceId])) ?? emptyChats;
}

/** The conversation of the chat that is shown (empty when there is none yet). */
export function useConversation(workspaceId: string | null): Conversation {
  const workspace = useWorkspaceChats(workspaceId);
  return activeChat(workspace)?.conversation ?? emptyConversation;
}

/** The id of the chat that is shown, or `null` when the workspace has none yet. */
export function useActiveChatId(workspaceId: string | null): string | null {
  return useWorkspaceChats(workspaceId).activeId;
}

export function useChatActions() {
  const start = useChatsStore((state) => state.start);
  const apply = useChatsStore((state) => state.apply);
  const answer = useChatsStore((state) => state.answer);
  const finish = useChatsStore((state) => state.finish);
  const create = useChatsStore((state) => state.create);
  const select = useChatsStore((state) => state.select);
  const remove = useChatsStore((state) => state.remove);
  const rename = useChatsStore((state) => state.rename);
  return { start, apply, answer, finish, create, select, remove, rename };
}

/** What the agent is doing in every workspace, for the workspace list. */
export function useAgentActivities(): Record<string, AgentWorkState> {
  return activitiesOf(useChatsStore((state) => state.byWorkspace));
}
