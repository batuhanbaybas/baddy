import { describe, expect, it } from "vitest";
import { addChat, emptyChats, newChat } from "./chats";
import { parseChatsFile, toChatsFile } from "./chatsFile";
import { applyEvent, startTurn } from "./conversation";

const finished = applyEvent(startTurn(newChat("a", "t").conversation, "Fix it"), {
  type: "message",
  messageId: null,
  text: "Done.",
});

describe("chats file", () => {
  it("round-trips a workspace's chats", () => {
    const chat = {
      ...newChat("a", "2026-12-10T10:00:00Z"),
      title: "Fix it",
      conversation: { ...finished, status: "idle" as const },
    };
    const workspace = addChat(emptyChats, chat);
    const read = parseChatsFile(JSON.parse(JSON.stringify(toChatsFile("w1", workspace))));
    expect(read).toEqual(workspace);
  });

  it("reads nothing from another version or a damaged file", () => {
    expect(parseChatsFile(null)).toBeNull();
    expect(parseChatsFile({ version: 2, chats: [] })).toBeNull();
    expect(parseChatsFile({ version: 1, chats: "no" })).toBeNull();
  });

  it("drops a damaged chat or entry and keeps the rest", () => {
    const good = { id: "a", title: "Good", createdAt: "t", conversation: { entries: [], status: "idle", nextId: 1 } };
    const damaged = {
      id: "b",
      title: "Half",
      createdAt: "t",
      conversation: {
        entries: [
          { kind: "user", id: "user-1", text: "hi" },
          { kind: "user", id: "user-2" },
          { kind: "alien", id: "x" },
        ],
        status: "idle",
        nextId: 3,
      },
    };
    const read = parseChatsFile({ version: 1, activeChatId: "b", chats: [good, 42, { id: "c" }, damaged, good] });
    expect(read?.chats.map((chat) => chat.id)).toEqual(["a", "b"]);
    expect(read?.chats[1]?.conversation.entries).toHaveLength(1);
    expect(read?.activeId).toBe("b");
  });

  it("shows the last chat when the saved active one is gone", () => {
    const chat = { id: "a", title: "A", createdAt: "t", conversation: { entries: [], status: "idle", nextId: 1 } };
    expect(parseChatsFile({ version: 1, activeChatId: "nope", chats: [chat] })?.activeId).toBe("a");
  });

  it("closes a turn that was running when baddy quit", () => {
    const running = {
      id: "a",
      title: "A",
      createdAt: "t",
      conversation: {
        entries: [
          { kind: "user", id: "user-1", text: "go" },
          { kind: "permission", id: "r1", toolCallId: "t", title: null, options: [], answer: null },
        ],
        status: "running",
        nextId: 2,
      },
    };
    const conversation = parseChatsFile({ version: 1, activeChatId: "a", chats: [running] })?.chats[0]?.conversation;
    expect(conversation?.status).toBe("idle");
    expect(conversation?.entries.some((entry) => entry.kind === "permission" && entry.answer?.optionId === null)).toBe(
      true,
    );
    expect(conversation?.entries.at(-1)).toMatchObject({ kind: "notice", tone: "error" });
  });
});
