import { describe, expect, it } from "vitest";
import {
  activitiesOf,
  addChat,
  emptyChats,
  newChat,
  newChatBlockedReason,
  removeChat,
  renameChat,
  selectChat,
  switchChat,
  titleFromMessage,
  updateConversation,
  workspaceActivity,
} from "./chats";
import { applyEvent, emptyConversation, startTurn } from "./conversation";

const a = newChat("a", "2026-12-10T10:00:00Z");
const b = newChat("b", "2026-12-10T11:00:00Z");
const c = newChat("c", "2026-12-10T12:00:00Z");
const three = [a, b, c].reduce(addChat, emptyChats);

describe("titleFromMessage", () => {
  it("uses the first line", () => {
    expect(titleFromMessage("  Fix the login\nthen the logout ")).toBe("Fix the login");
  });

  it("cuts a long line at a word", () => {
    const title = titleFromMessage("Please rewrite the whole settings page so it uses the new grid layout");
    expect(title.endsWith("…")).toBe(true);
    expect(title.length).toBeLessThanOrEqual(41);
    expect(title.startsWith("Please rewrite the whole settings")).toBe(true);
  });

  it("falls back for an empty message", () => {
    expect(titleFromMessage("  \n ")).toBe("New chat");
  });
});

describe("chat list", () => {
  it("shows the chat that was added last", () => {
    expect(three.activeId).toBe("c");
    expect(three.chats.map((chat) => chat.id)).toEqual(["a", "b", "c"]);
  });

  it("selects only chats that exist", () => {
    expect(selectChat(three, "a").activeId).toBe("a");
    expect(selectChat(three, "zzz")).toBe(three);
  });

  it("moves to the previous neighbour when the shown chat is removed", () => {
    expect(removeChat(three, "c").activeId).toBe("b");
    expect(removeChat(selectChat(three, "a"), "a").activeId).toBe("b");
    expect(removeChat(removeChat(three, "a"), "b").activeId).toBe("c");
  });

  it("keeps the shown chat when another one is removed, and ends empty", () => {
    const removed = removeChat(three, "a");
    expect(removed.activeId).toBe("c");
    expect(removed.chats.map((chat) => chat.id)).toEqual(["b", "c"]);
    expect(removeChat(addChat(emptyChats, a), "a")).toEqual(emptyChats);
  });

  it("renames, but never to an empty title", () => {
    expect(renameChat(three, "b", "  Tests ").chats[1]?.title).toBe("Tests");
    expect(renameChat(three, "b", "  ")).toBe(three);
  });
});

describe("activity", () => {
  it("is the most urgent state of any chat", () => {
    const working = updateConversation(three, "b", (conversation) => startTurn(conversation, "go"));
    expect(workspaceActivity(three)).toBe("idle");
    expect(workspaceActivity(working)).toBe("working");
    const asking = updateConversation(working, "a", (conversation) =>
      applyEvent(startTurn(conversation, "go"), {
        type: "permission",
        requestId: "r",
        toolCallId: "t",
        title: null,
        options: [],
      }),
    );
    expect(activitiesOf({ w1: asking, w2: three })).toEqual({ w1: "asking", w2: "idle" });
  });
});

describe("newChatBlockedReason", () => {
  it("blocks a new chat while there is no chat or the shown one is empty", () => {
    expect(newChatBlockedReason(emptyChats)).toMatch(/empty/);
    expect(newChatBlockedReason(addChat(emptyChats, newChat("a", "2026-01-01")))).toMatch(/empty/);
  });

  it("allows a new chat once the shown chat has a message", () => {
    const started = startTurn(emptyConversation, "hello");
    const workspace = addChat(emptyChats, { ...newChat("a", "2026-01-01"), conversation: started });
    expect(newChatBlockedReason(workspace)).toBeNull();
  });
});

describe("switchChat", () => {
  const talked = { ...newChat("a", "2026-01-01"), conversation: startTurn(emptyConversation, "hello") };
  const blank = newChat("b", "2026-01-02");

  it("drops the chat that was left when it never got a message", () => {
    const workspace = addChat(addChat(emptyChats, talked), blank);
    expect(switchChat(workspace, "a")).toEqual({ chats: [talked], activeId: "a" });
  });

  it("keeps the chat that was left when it has messages", () => {
    const workspace = addChat(addChat(emptyChats, blank), talked);
    expect(switchChat(workspace, "b").chats).toHaveLength(2);
  });

  it("changes nothing for the shown or an unknown chat", () => {
    const workspace = addChat(emptyChats, talked);
    expect(switchChat(workspace, "a")).toBe(workspace);
    expect(switchChat(workspace, "zzz")).toBe(workspace);
  });
});
