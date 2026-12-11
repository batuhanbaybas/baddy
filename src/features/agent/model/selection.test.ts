import { describe, expect, it } from "vitest";
import type { Agent } from "@/shared/types";
import { buildAgentMessage, catalogFromQuery, resolveSelection } from "./selection";

const modes = [
  { id: "default", name: "Ask before edits", description: "Asks first." },
  { id: "plan", name: "Plan only", description: "Plans only." },
];
const claudeCode: Agent = {
  modes,
  maker: "M",
  connection: { kind: "claude" },
  installed: true,
  id: "claude-code",
  name: "Claude Code",
  models: [
    { id: "default", name: "Default", description: null },
    { id: "opus", name: "Opus", description: null },
  ],
};
const codex: Agent = {
  modes,
  maker: "M",
  connection: { kind: "claude" },
  installed: true,
  id: "codex",
  name: "Codex",
  models: [{ id: "default", name: "Default", description: null }],
};
const agents = [claudeCode, codex];

describe("resolveSelection", () => {
  it("defaults to the first agent and its first model", () => {
    expect(resolveSelection(agents, {})).toEqual({ agent: claudeCode, modelId: "default", modeId: "default" });
  });

  it("keeps a valid agent and model", () => {
    expect(resolveSelection(agents, { agentId: "claude-code", modelId: "opus" })?.modelId).toBe("opus");
  });

  it("falls back to the agent's default model when the model does not belong to it", () => {
    expect(resolveSelection(agents, { agentId: "codex", modelId: "opus" })).toEqual({
      agent: codex,
      modelId: "default",
      modeId: "default",
    });
  });

  it("keeps a valid mode and falls back to the default for an unknown one", () => {
    expect(resolveSelection(agents, { modeId: "plan" })?.modeId).toBe("plan");
    expect(resolveSelection(agents, { modeId: "bypass" })?.modeId).toBe("default");
  });

  it("falls back to the first agent when the agent is unknown", () => {
    expect(resolveSelection(agents, { agentId: "gone" })?.agent.id).toBe("claude-code");
  });

  it("returns null when there are no agents or the agent has no models", () => {
    expect(resolveSelection([], {})).toBeNull();
    expect(
      resolveSelection(
        [
          { id: "x", name: "X", maker: "M", connection: { kind: "claude" }, installed: true, models: [], modes },
          {
            id: "y",
            name: "Y",
            maker: "M",
            connection: { kind: "claude" },
            installed: true,
            models: [{ id: "default", name: "Default", description: null }],
            modes: [],
          },
        ],
        {},
      ),
    ).toBeNull();
  });
});

describe("buildAgentMessage", () => {
  const selection = { agent: codex, modelId: "default", modeId: "plan" };

  const target = { workspaceId: "w1", projectPath: "/p" };

  it("trims the draft into a request", () => {
    expect(buildAgentMessage(selection, "  Fix the test \n", target)).toEqual({
      workspaceId: "w1",
      projectPath: "/p",
      agentId: "codex",
      modelId: "default",
      modeId: "plan",
      message: "Fix the test",
    });
  });

  it("returns null for a blank draft, a missing selection or no workspace", () => {
    expect(buildAgentMessage(selection, "   ", target)).toBeNull();
    expect(buildAgentMessage(null, "Fix it", target)).toBeNull();
    expect(buildAgentMessage(selection, "Fix it", null)).toBeNull();
  });
});

describe("catalogFromQuery", () => {
  it("is loading until the list arrived", () => {
    expect(catalogFromQuery({ status: "pending" })).toEqual({ status: "loading" });
  });

  it("is ready with the agents", () => {
    expect(catalogFromQuery({ status: "success", data: [claudeCode] })).toEqual({
      status: "ready",
      agents: [claudeCode],
    });
  });

  it("carries the error", () => {
    const error = { kind: "unknown" as const, message: "no backend" };
    expect(catalogFromQuery({ status: "error", error })).toEqual({ status: "error", error });
  });
});
