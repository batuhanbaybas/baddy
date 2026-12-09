import { describe, expect, it } from "vitest";
import type { AgentEvent } from "@/shared/types";
import {
  answerPermission,
  applyEvent,
  emptyConversation,
  finishTurn,
  isAllowing,
  pendingPermission,
  startTurn,
  type Conversation,
} from "./conversation";

const run = (events: AgentEvent[], from: Conversation = startTurn(emptyConversation, "Fix it")) =>
  events.reduce(applyEvent, from);

const toolCall: AgentEvent = {
  type: "toolCall",
  id: "t1",
  title: "Edit a.rs",
  kind: "edit",
  status: "pending",
  content: [],
};
const permission: AgentEvent = {
  type: "permission",
  requestId: "perm-0",
  toolCallId: "t1",
  title: "Edit a.rs",
  options: [
    { optionId: "allow", name: "Allow", kind: "allowOnce" },
    { optionId: "deny", name: "Deny", kind: "rejectOnce" },
  ],
};

describe("startTurn", () => {
  it("adds the user's message and marks the agent as working", () => {
    const conversation = startTurn(emptyConversation, "Fix it");
    expect(conversation.status).toBe("running");
    expect(conversation.entries).toEqual([{ kind: "user", id: "user-1", text: "Fix it" }]);
  });
});

describe("applyEvent", () => {
  it("joins chunks of the same message and splits on a new message id", () => {
    const conversation = run([
      { type: "message", messageId: "m1", text: "Hel" },
      { type: "message", messageId: "m1", text: "lo" },
      { type: "message", messageId: "m2", text: "Again" },
    ]);
    expect(conversation.entries.filter((entry) => entry.kind === "agent").map((entry) => entry.text)).toEqual([
      "Hello",
      "Again",
    ]);
  });

  it("keeps thoughts apart from messages and starts a message after a tool call", () => {
    const conversation = run([
      { type: "thought", messageId: null, text: "hm" },
      { type: "message", messageId: null, text: "A" },
      toolCall,
      { type: "message", messageId: null, text: "B" },
    ]);
    expect(conversation.entries.map((entry) => entry.kind)).toEqual(["user", "thought", "agent", "tool", "agent"]);
  });

  it("updates a tool call in place and ignores updates for unknown ones", () => {
    const conversation = run([
      toolCall,
      {
        type: "toolUpdate",
        id: "t1",
        title: null,
        kind: null,
        status: "completed",
        content: [{ type: "text", text: "ok" }],
      },
      { type: "toolUpdate", id: "nope", title: "x", kind: null, status: null, content: null },
    ]);
    const tools = conversation.entries.filter((entry) => entry.kind === "tool");
    expect(tools).toHaveLength(1);
    expect(tools[0]).toMatchObject({
      title: "Edit a.rs",
      status: "completed",
      content: [{ type: "text", text: "ok" }],
    });
  });

  it("replaces a repeated tool call and a repeated plan", () => {
    const conversation = run([
      toolCall,
      { ...toolCall, status: "inProgress" },
      { type: "plan", entries: [{ content: "a", status: "pending" }] },
      { type: "plan", entries: [{ content: "a", status: "completed" }] },
    ]);
    expect(conversation.entries.filter((entry) => entry.kind === "tool")).toHaveLength(1);
    const plans = conversation.entries.filter((entry) => entry.kind === "plan");
    expect(plans).toHaveLength(1);
    expect(plans[0]?.entries[0]?.status).toBe("completed");
  });
});

describe("permissions", () => {
  it("waits for an answer, then is answered", () => {
    const asked = run([permission]);
    expect(pendingPermission(asked)?.id).toBe("perm-0");
    const answered = answerPermission(asked, "perm-0", "allow");
    expect(pendingPermission(answered)).toBeUndefined();
    expect(answered.entries.at(-1)).toMatchObject({ kind: "permission", answer: { optionId: "allow" } });
  });

  it("tells allowing options from refusing ones", () => {
    expect(isAllowing({ optionId: "a", name: "Allow", kind: "allowAlways" })).toBe(true);
    expect(isAllowing({ optionId: "r", name: "Deny", kind: "rejectOnce" })).toBe(false);
  });
});

describe("finishTurn", () => {
  it("goes idle without a notice after a normal end", () => {
    const conversation = finishTurn(run([]), { stopReason: "endTurn" });
    expect(conversation.status).toBe("idle");
    expect(conversation.entries.map((entry) => entry.kind)).toEqual(["user"]);
  });

  it("explains a stop and an error, and closes questions nobody answered", () => {
    const stopped = finishTurn(run([permission]), { stopReason: "cancelled" });
    expect(stopped.entries.at(-1)).toMatchObject({ kind: "notice", tone: "info", text: "Stopped." });
    expect(pendingPermission(stopped)).toBeUndefined();
    const failed = finishTurn(run([]), { error: "the agent stopped" });
    expect(failed.entries.at(-1)).toMatchObject({ kind: "notice", tone: "error", text: "the agent stopped" });
  });

  it("gives every entry its own id", () => {
    const conversation = finishTurn(startTurn(finishTurn(startTurn(emptyConversation, "a"), { error: "x" }), "b"), {
      error: "y",
    });
    const ids = conversation.entries.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
