import { accountStatus, type AccountStatus } from "@/features/agent/lib/claudeAccount";
import type { ClaudeAccount } from "@/shared/types";

/** The agent's id for Claude Code (the one provider so far). */
export const CLAUDE_AGENT_ID = "claude-code";

/** Whether the agent can be used right now (Claude: signed in). An agent baddy knows nothing about cannot. */
export function agentStatus(agentId: string, claude: ClaudeAccount | undefined): AccountStatus {
  if (agentId === CLAUDE_AGENT_ID) return accountStatus(claude);
  return { tone: "neutral", label: "Not set up" };
}

/** Who makes the agent, as a short line under its name. */
export function agentProvider(agentId: string): string {
  if (agentId === CLAUDE_AGENT_ID) return "Anthropic";
  return "Other provider";
}
