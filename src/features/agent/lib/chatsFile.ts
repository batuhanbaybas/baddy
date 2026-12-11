/**
 * The chats file of a workspace, `.baddy/chats/<workspaceId>.json` (`ChatsFileV1`; Rust keeps the chats as opaque
 * JSON, so their shape is checked here). A chat or entry that does not match is dropped and the rest kept: one
 * damaged entry must not cost the user the whole history.
 */

import { type Chat, type WorkspaceChats } from "@/features/agent/lib/chats";
import { finishTurn, type Conversation, type ConversationEntry } from "@/features/agent/lib/conversation";
import type { ChatsFileV1 } from "@/shared/types";

type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const isString = (value: unknown): value is string => typeof value === "string";
const isArray = (value: unknown): value is unknown[] => Array.isArray(value);

/** Whether `value` is a conversation entry of a known kind with the fields the UI reads. */
export function isEntry(value: unknown): value is ConversationEntry {
  if (!isObject(value) || !isString(value.id)) return false;
  switch (value.kind) {
    case "user":
      return isString(value.text);
    case "agent":
    case "thought":
      return isString(value.text) && (value.messageId === null || isString(value.messageId));
    case "tool":
      return isString(value.title) && isString(value.toolKind) && isString(value.status) && isArray(value.content);
    case "plan":
      return isArray(value.entries);
    case "permission":
      return isString(value.toolCallId) && isArray(value.options) && (value.answer === null || isObject(value.answer));
    case "notice":
      return (value.tone === "info" || value.tone === "error") && isString(value.text);
    default:
      return false;
  }
}

const INTERRUPTED = "baddy was closed while the agent was working, so this answer may be incomplete.";

/** A conversation read from disk: nothing is running anymore, and an interrupted turn says so. */
function restore(entries: ConversationEntry[], nextId: number, wasRunning: boolean): Conversation {
  const conversation: Conversation = { entries, status: wasRunning ? "running" : "idle", nextId };
  return wasRunning ? finishTurn(conversation, { error: INTERRUPTED }) : conversation;
}

function parseChat(value: unknown): Chat | null {
  if (!isObject(value)) return null;
  const { id, title, createdAt, conversation } = value;
  if (!isString(id) || id.length === 0 || !isString(title) || !isString(createdAt) || !isObject(conversation)) {
    return null;
  }
  const entries = isArray(conversation.entries) ? conversation.entries.filter(isEntry) : [];
  const nextId =
    typeof conversation.nextId === "number" && Number.isInteger(conversation.nextId) ? conversation.nextId : 1;
  return {
    id,
    title,
    createdAt,
    conversation: restore(entries, Math.max(nextId, entries.length + 1), conversation.status === "running"),
  };
}

/** The workspace's chats in `value` (what `load_chats` returned), or `null` when it holds none. */
export function parseChatsFile(value: unknown): WorkspaceChats | null {
  if (!isObject(value) || value.version !== 1 || !isArray(value.chats)) return null;
  const chats: Chat[] = [];
  for (const raw of value.chats) {
    const chat = parseChat(raw);
    if (chat && !chats.some((known) => known.id === chat.id)) chats.push(chat);
  }
  const wanted = value.activeChatId;
  const activeId = chats.find((chat) => chat.id === wanted)?.id ?? chats.at(-1)?.id ?? null;
  return chats.length === 0 ? null : { chats, activeId };
}

/** What gets written for a workspace's chats. */
export function toChatsFile(workspaceId: string, workspace: WorkspaceChats): ChatsFileV1 {
  return { version: 1, workspaceId, activeChatId: workspace.activeId, chats: workspace.chats };
}
