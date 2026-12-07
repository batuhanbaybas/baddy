import { describe, expect, it } from "vitest";
import type { Agent } from "@/shared/types";
import { buildAgentMessage, resolveSelection } from "./selection";

const claudeCode: Agent = {
  id: "claude-code",
  name: "Claude Code",
  models: [
    { id: "default", name: "Default" },
    { id: "opus", name: "Opus" },
  ],
};
const codex: Agent = { id: "codex", name: "Codex", models: [{ id: "default", name: "Default" }] };
const agents = [claudeCode, codex];

describe("resolveSelection", () => {
  it("defaults to the first agent and its first model", () => {
    expect(resolveSelection(agents, {})).toEqual({ agent: claudeCode, modelId: "default" });
  });

  it("keeps a valid agent and model", () => {
    expect(resolveSelection(agents, { agentId: "claude-code", modelId: "opus" })?.modelId).toBe("opus");
  });

  it("falls back to the agent's default model when the model does not belong to it", () => {
    expect(resolveSelection(agents, { agentId: "codex", modelId: "opus" })).toEqual({
      agent: codex,
      modelId: "default",
    });
  });

  it("falls back to the first agent when the agent is unknown", () => {
    expect(resolveSelection(agents, { agentId: "gone" })?.agent.id).toBe("claude-code");
  });

  it("returns null when there are no agents or the agent has no models", () => {
    expect(resolveSelection([], {})).toBeNull();
    expect(resolveSelection([{ id: "x", name: "X", models: [] }], {})).toBeNull();
  });
});

describe("buildAgentMessage", () => {
  const selection = { agent: codex, modelId: "default" };

  it("trims the draft into a request", () => {
    expect(buildAgentMessage(selection, "  Fix the test \n")).toEqual({
      agentId: "codex",
      modelId: "default",
      message: "Fix the test",
    });
  });

  it("returns null for a blank draft or a missing selection", () => {
    expect(buildAgentMessage(selection, "   ")).toBeNull();
    expect(buildAgentMessage(null, "Fix it")).toBeNull();
  });
});
