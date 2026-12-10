import { create } from "zustand";
import { activitiesOf, type AgentWorkState } from "@/features/agent/lib/activity";
import {
  answerPermission,
  applyEvent,
  emptyConversation,
  finishTurn,
  startTurn,
  type Conversation,
} from "@/features/agent/lib/conversation";
import type { AgentEvent, TurnResult } from "@/shared/types";

type ConversationsState = {
  /** One conversation per workspace; kept in memory (the agent's own session is too). */
  byWorkspace: Record<string, Conversation>;
  start: (workspaceId: string, text: string) => void;
  apply: (workspaceId: string, event: AgentEvent) => void;
  answer: (workspaceId: string, requestId: string, optionId: string | null) => void;
  finish: (workspaceId: string, outcome: TurnResult | { error: string }) => void;
  clear: (workspaceId: string) => void;
};

function update(
  state: ConversationsState,
  workspaceId: string,
  change: (conversation: Conversation) => Conversation,
): Pick<ConversationsState, "byWorkspace"> {
  const current = state.byWorkspace[workspaceId] ?? emptyConversation;
  return { byWorkspace: { ...state.byWorkspace, [workspaceId]: change(current) } };
}

const useConversationsStore = create<ConversationsState>()((set) => ({
  byWorkspace: {},
  start: (workspaceId, text) => {
    set((state) => update(state, workspaceId, (conversation) => startTurn(conversation, text)));
  },
  apply: (workspaceId, event) => {
    set((state) => update(state, workspaceId, (conversation) => applyEvent(conversation, event)));
  },
  answer: (workspaceId, requestId, optionId) => {
    set((state) => update(state, workspaceId, (conversation) => answerPermission(conversation, requestId, optionId)));
  },
  finish: (workspaceId, outcome) => {
    set((state) => update(state, workspaceId, (conversation) => finishTurn(conversation, outcome)));
  },
  clear: (workspaceId) => {
    set((state) => ({ byWorkspace: { ...state.byWorkspace, [workspaceId]: emptyConversation } }));
  },
}));

/** The workspace's conversation with the agent (empty when nothing was sent yet). */
export function useConversation(workspaceId: string | null): Conversation {
  return (
    useConversationsStore((state) => (workspaceId === null ? undefined : state.byWorkspace[workspaceId])) ??
    emptyConversation
  );
}

export function useConversationActions() {
  const start = useConversationsStore((state) => state.start);
  const apply = useConversationsStore((state) => state.apply);
  const answer = useConversationsStore((state) => state.answer);
  const finish = useConversationsStore((state) => state.finish);
  const clear = useConversationsStore((state) => state.clear);
  return { start, apply, answer, finish, clear };
}

/** What the agent is doing in every workspace, for the workspace list. */
export function useAgentActivities(): Record<string, AgentWorkState> {
  return activitiesOf(useConversationsStore((state) => state.byWorkspace));
}
