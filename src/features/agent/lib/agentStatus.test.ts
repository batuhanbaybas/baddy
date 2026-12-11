import { describe, expect, it } from "vitest";
import { agentProvider, agentStatus, CLAUDE_AGENT_ID, findUpcomingAgent, UPCOMING_AGENTS } from "./agentStatus";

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
    expect(agentProvider("codex")).toBe("OpenAI");
    expect(agentProvider("other")).toBe("Other provider");
  });
});

describe("upcoming agents", () => {
  it("never reuse the id of a real agent and have unique ids", () => {
    const ids = UPCOMING_AGENTS.map((agent) => agent.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain(CLAUDE_AGENT_ID);
  });

  it("are found by id", () => {
    expect(findUpcomingAgent("gemini-cli")?.name).toBe("Gemini CLI");
    expect(findUpcomingAgent(CLAUDE_AGENT_ID)).toBeUndefined();
    expect(findUpcomingAgent(null)).toBeUndefined();
  });
});
