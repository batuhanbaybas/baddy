import { describe, expect, it } from "vitest";
import { applyEvent, emptyConversation, startTurn } from "./conversation";
import { attentionMarker, closedDrawer, lastAgentLine, syncDrawer, toggleDrawer } from "./drawer";

const asked = applyEvent(startTurn(emptyConversation, "Fix it"), {
  type: "permission",
  requestId: "perm-0",
  toolCallId: "t1",
  title: "Edit a.rs",
  options: [],
});

describe("attentionMarker", () => {
  it("counts the user's messages and the agent's questions only", () => {
    const chatty = applyEvent(startTurn(emptyConversation, "Fix it"), { type: "message", messageId: null, text: "ok" });
    expect(attentionMarker(emptyConversation)).toBe(0);
    expect(attentionMarker(chatty)).toBe(1);
    expect(attentionMarker(asked)).toBe(2);
  });
});

describe("lastAgentLine", () => {
  it("gives the latest agent text on one line", () => {
    const conversation = [
      { type: "message", messageId: "a", text: "First" },
      { type: "message", messageId: "b", text: "  Second\n  part " },
    ].reduce((state, event) => applyEvent(state, { ...event, type: "message" }), startTurn(emptyConversation, "Go"));
    expect(lastAgentLine(conversation)).toBe("Second part");
  });

  it("shows the agent's Markdown as plain text", () => {
    const conversation = applyEvent(startTurn(emptyConversation, "Go"), {
      type: "message",
      messageId: "a",
      text: "## Done\nI **fixed** `parse`.",
    });
    expect(lastAgentLine(conversation)).toBe("Done I fixed parse.");
  });

  it("is null before the agent said anything", () => {
    expect(lastAgentLine(startTurn(emptyConversation, "Go"))).toBeNull();
  });
});

describe("drawer state", () => {
  it("toggles by hand", () => {
    expect(toggleDrawer(closedDrawer).open).toBe(true);
    expect(toggleDrawer(toggleDrawer(closedDrawer)).open).toBe(false);
  });

  it("opens when something new needs attention, even after the user closed it", () => {
    const sent = syncDrawer(closedDrawer, 1);
    expect(sent).toEqual({ open: true, seen: 1 });
    const closed = toggleDrawer(sent);
    expect(syncDrawer(closed, 1)).toBe(closed);
    expect(syncDrawer(closed, 2)).toEqual({ open: true, seen: 2 });
  });

  it("keeps its state when the conversation is cleared, and counts again afterwards", () => {
    const open = { open: true, seen: 3 };
    expect(syncDrawer(open, 0)).toEqual({ open: true, seen: 0 });
    expect(syncDrawer({ open: false, seen: 0 }, 1).open).toBe(true);
  });
});
