import type {
  AgentEvent,
  PermissionChoice,
  PlanItem,
  ToolKind,
  ToolOutput,
  ToolStatus,
  TurnResult,
} from "@/shared/types";

/** One thing in the conversation with the agent, in the order it happened. */
export type ConversationEntry =
  | { kind: "user"; id: string; text: string }
  | { kind: "agent"; id: string; messageId: string | null; text: string }
  | { kind: "thought"; id: string; messageId: string | null; text: string }
  | { kind: "tool"; id: string; title: string; toolKind: ToolKind; status: ToolStatus; content: ToolOutput[] }
  | { kind: "plan"; id: string; entries: PlanItem[] }
  | {
      kind: "permission";
      id: string;
      toolCallId: string;
      title: string | null;
      options: PermissionChoice[];
      /** `null` while waiting; then the chosen option id, or `null` inside `answer` for a refusal. */
      answer: { optionId: string | null } | null;
    }
  | { kind: "notice"; id: string; tone: "info" | "error"; text: string };

export type Conversation = {
  entries: ConversationEntry[];
  /** `running` from sending a message until the agent's turn ends. */
  status: "idle" | "running";
  nextId: number;
};

export const emptyConversation: Conversation = { entries: [], status: "idle", nextId: 1 };

function withEntry(conversation: Conversation, entries: ConversationEntry[]): Conversation {
  return { ...conversation, entries };
}

function entryId(conversation: Conversation, prefix: string): string {
  return `${prefix}-${String(conversation.nextId)}`;
}

/** The user sent a message: it joins the conversation and the agent is now working. */
export function startTurn(conversation: Conversation, text: string): Conversation {
  const id = entryId(conversation, "user");
  return {
    entries: [...conversation.entries, { kind: "user", id, text }],
    status: "running",
    nextId: conversation.nextId + 1,
  };
}

/** Adds streamed text to the last entry when it is the same message, else starts a new entry. */
function addText(conversation: Conversation, kind: "agent" | "thought", messageId: string | null, text: string) {
  const last = conversation.entries.at(-1);
  if (last?.kind === kind && last.messageId === messageId) {
    return withEntry(conversation, [...conversation.entries.slice(0, -1), { ...last, text: last.text + text }]);
  }
  const id = entryId(conversation, kind);
  return {
    ...conversation,
    entries: [...conversation.entries, { kind, id, messageId, text }],
    nextId: conversation.nextId + 1,
  };
}

/** Applies one thing the agent did. */
export function applyEvent(conversation: Conversation, event: AgentEvent): Conversation {
  switch (event.type) {
    case "message":
      return addText(conversation, "agent", event.messageId, event.text);
    case "thought":
      return addText(conversation, "thought", event.messageId, event.text);
    case "toolCall": {
      const entry: ConversationEntry = {
        kind: "tool",
        id: event.id,
        title: event.title,
        toolKind: event.kind,
        status: event.status,
        content: event.content,
      };
      const known = conversation.entries.some((candidate) => candidate.kind === "tool" && candidate.id === event.id);
      return withEntry(
        conversation,
        known
          ? conversation.entries.map((candidate) =>
              candidate.kind === "tool" && candidate.id === event.id ? entry : candidate,
            )
          : [...conversation.entries, entry],
      );
    }
    case "toolUpdate":
      return withEntry(
        conversation,
        conversation.entries.map((entry) =>
          entry.kind === "tool" && entry.id === event.id
            ? {
                ...entry,
                title: event.title ?? entry.title,
                toolKind: event.kind ?? entry.toolKind,
                status: event.status ?? entry.status,
                content: event.content ?? entry.content,
              }
            : entry,
        ),
      );
    case "plan": {
      const plan: ConversationEntry = { kind: "plan", id: "plan", entries: event.entries };
      const known = conversation.entries.some((entry) => entry.kind === "plan");
      return withEntry(
        conversation,
        known
          ? conversation.entries.map((entry) => (entry.kind === "plan" ? plan : entry))
          : [...conversation.entries, plan],
      );
    }
    case "permission":
      return withEntry(conversation, [
        ...conversation.entries,
        {
          kind: "permission",
          id: event.requestId,
          toolCallId: event.toolCallId,
          title: event.title,
          options: event.options,
          answer: null,
        },
      ]);
  }
}

/** The user answered a permission request (`optionId` null = refused). */
export function answerPermission(conversation: Conversation, requestId: string, optionId: string | null) {
  return withEntry(
    conversation,
    conversation.entries.map((entry) =>
      entry.kind === "permission" && entry.id === requestId ? { ...entry, answer: { optionId } } : entry,
    ),
  );
}

/** The request the agent is waiting on, if any (the oldest unanswered one). */
export function pendingPermission(conversation: Conversation) {
  return conversation.entries.find(
    (entry): entry is Extract<ConversationEntry, { kind: "permission" }> =>
      entry.kind === "permission" && entry.answer === null,
  );
}

const stopNotices: Record<TurnResult["stopReason"], { tone: "info" | "error"; text: string } | null> = {
  endTurn: null,
  cancelled: { tone: "info", text: "Stopped." },
  maxTokens: { tone: "error", text: "The agent stopped because the answer got too long." },
  maxTurnRequests: { tone: "error", text: "The agent stopped after too many steps." },
  refusal: { tone: "error", text: "The agent declined to continue." },
};

/** The agent's turn is over, with this result or this error message. Questions nobody answered are closed. */
export function finishTurn(conversation: Conversation, outcome: TurnResult | { error: string }): Conversation {
  const notice = "error" in outcome ? { tone: "error" as const, text: outcome.error } : stopNotices[outcome.stopReason];
  const closed = conversation.entries.map((entry) =>
    entry.kind === "permission" && entry.answer === null ? { ...entry, answer: { optionId: null } } : entry,
  );
  const id = entryId(conversation, "notice");
  return {
    entries: notice ? [...closed, { kind: "notice", id, ...notice }] : closed,
    status: "idle",
    nextId: notice ? conversation.nextId + 1 : conversation.nextId,
  };
}

/** Whether a permission option allows the action (for choosing which button is the main one). */
export function isAllowing(option: PermissionChoice): boolean {
  return option.kind === "allowOnce" || option.kind === "allowAlways";
}
