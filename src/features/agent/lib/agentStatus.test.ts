import { describe, expect, it } from "vitest";
import { agentProvider, agentStatus, CLAUDE_AGENT_ID } from "./agentStatus";

describe("agentStatus", () => {
  it("follows the Claude account for Claude Code", () => {
    expect(agentStatus(CLAUDE_AGENT_ID, { state: "signedIn", email: null, plan: null })).toEqual({
      tone: "success",
      label: "Connected",
    });
    expect(agentStatus(CLAUDE_AGENT_ID, undefined).label).toBe("Checking…");
  });

  it("does not claim anything about an agent it does not know", () => {
    expect(agentStatus("other", { state: "signedIn", email: null, plan: null })).toEqual({
      tone: "neutral",
      label: "Not set up",
    });
  });
});

describe("agentProvider", () => {
  it("names the maker", () => {
    expect(agentProvider(CLAUDE_AGENT_ID)).toBe("Anthropic");
    expect(agentProvider("other")).toBe("Other provider");
  });
});
