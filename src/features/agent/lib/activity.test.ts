import { describe, expect, it } from "vitest";
import { activitiesOf, activityLabel, agentActivity } from "./activity";
import { applyEvent, emptyConversation, startTurn } from "./conversation";

const working = startTurn(emptyConversation, "do it");

describe("agentActivity", () => {
  it("is idle before a message and working while a turn runs", () => {
    expect(agentActivity(emptyConversation)).toBe("idle");
    expect(agentActivity(working)).toBe("working");
  });

  it("asks while a permission is unanswered, even though the turn still runs", () => {
    const asking = applyEvent(working, {
      type: "permission",
      requestId: "r1",
      toolCallId: "t1",
      title: "Edit a.ts",
      options: [],
    });
    expect(agentActivity(asking)).toBe("asking");
  });
});

describe("activitiesOf and activityLabel", () => {
  it("maps every workspace and words only the busy states", () => {
    expect(activitiesOf({ a: working, b: emptyConversation })).toEqual({ a: "working", b: "idle" });
    expect(activityLabel("idle")).toBeNull();
    expect(activityLabel("working")).toBe("Agent is working");
    expect(activityLabel("asking")).toContain("waiting");
  });
});
