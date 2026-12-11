import { accountStatus, type AccountStatus } from "@/features/agent/lib/claudeAccount";
import type { Agent, ClaudeAccount } from "@/shared/types";

/** The agent's id for Claude Code, the one that signs in through baddy. */
export const CLAUDE_AGENT_ID = "claude-code";

/**
 * Whether the message box can use the agent now. Claude Code: signed in. The others sign in once in a terminal
 * and baddy cannot see that login, so being installed is as far as it can tell (a missing login comes back as the
 * agent's own error when the first message is sent).
 */
export function agentReady(agent: Agent, claude: ClaudeAccount | undefined): boolean {
  return agent.connection.kind === "claude" ? claude?.state === "signedIn" : agent.installed;
}

/** The badge in the agent list. */
export function agentStatus(agent: Agent, claude: ClaudeAccount | undefined): AccountStatus {
  if (agent.connection.kind === "claude") return accountStatus(claude);
  return agent.installed ? { tone: "success", label: "Installed" } : { tone: "neutral", label: "Not installed" };
}
