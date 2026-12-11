import { accountStatus, type AccountStatus } from "@/features/agent/lib/claudeAccount";
import type { ClaudeAccount } from "@/shared/types";

/** The agent's id for Claude Code (the one provider so far). */
export const CLAUDE_AGENT_ID = "claude-code";

/** Whether the agent can be used right now (Claude: signed in). An agent baddy knows nothing about cannot. */
export function agentStatus(agentId: string, claude: ClaudeAccount | undefined): AccountStatus {
  if (agentId === CLAUDE_AGENT_ID) return accountStatus(claude);
  return { tone: "neutral", label: "Not set up" };
}

/** An agent baddy cannot talk to yet; it is listed so people see what is planned. */
export type UpcomingAgent = { id: string; name: string; maker: string };

/** The popular agents that speak ACP (or can be reached through an adapter) and are planned next. */
export const UPCOMING_AGENTS: readonly UpcomingAgent[] = [
  { id: "codex", name: "Codex", maker: "OpenAI" },
  { id: "gemini-cli", name: "Gemini CLI", maker: "Google" },
  { id: "github-copilot", name: "GitHub Copilot", maker: "GitHub" },
  { id: "cursor", name: "Cursor", maker: "Anysphere" },
  { id: "opencode", name: "OpenCode", maker: "SST" },
];

export function findUpcomingAgent(agentId: string | null): UpcomingAgent | undefined {
  return UPCOMING_AGENTS.find((agent) => agent.id === agentId);
}

/** Who makes the agent, as a short line under its name. */
export function agentProvider(agentId: string): string {
  if (agentId === CLAUDE_AGENT_ID) return "Anthropic";
  return findUpcomingAgent(agentId)?.maker ?? "Other provider";
}
