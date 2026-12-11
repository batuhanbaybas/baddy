import { describe, expect, it } from "vitest";
import type { Agent, ClaudeAccount } from "@/shared/types";
import { agentReady, agentStatus } from "./agentStatus";

function agent(connection: Agent["connection"], installed: boolean): Agent {
  return { id: "a", name: "A", maker: "M", connection, installed, models: [], modes: [] };
}
const claude = agent({ kind: "claude" }, true);
const codex = (installed: boolean) =>
  agent(
    {
      kind: "terminal",
      install: "npm i -g x",
      signIn: "x login",
      docsUrl: "https://example.com",
      canSignIn: true,
      canCheck: false,
    },
    installed,
  );
const signedIn: ClaudeAccount = { state: "signedIn", email: null, plan: null };
const signedOut: ClaudeAccount = { state: "signedOut", email: null, plan: null };

describe("agentReady", () => {
  it("needs a Claude sign-in for Claude Code", () => {
    expect(agentReady(claude, signedIn)).toBe(true);
    expect(agentReady(claude, signedOut)).toBe(false);
    expect(agentReady(claude, undefined)).toBe(false);
  });

  it("needs the program for the others, whatever the Claude account says", () => {
    expect(agentReady(codex(true), signedOut)).toBe(true);
    expect(agentReady(codex(false), signedIn)).toBe(false);
  });
});

describe("agentStatus", () => {
  it("follows the Claude account for Claude Code", () => {
    expect(agentStatus(claude, signedIn)).toEqual({ tone: "success", label: "Connected" });
    expect(agentStatus(claude, undefined).label).toBe("Checking…");
  });

  it("says whether the other agents are installed", () => {
    expect(agentStatus(codex(true), undefined).label).toBe("Installed");
    expect(agentStatus(codex(false), undefined).label).toBe("Not installed");
  });
});
