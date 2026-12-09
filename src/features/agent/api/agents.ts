import { call } from "@/lib/tauri";
import type { Agent, AgentMessage, ClaudeAccount, ClaudeSignInMethod } from "@/shared/types";

/** Agents the user can talk to, from Rust (`list_agents`). */
export function listAgents(): Promise<Agent[]> {
  return call<Agent[]>("list_agents");
}

/** Sends an instruction/feedback message to an agent (`send_agent_message`). Rejects with an `AppError`. */
export function sendAgentMessage(request: AgentMessage): Promise<void> {
  return call<undefined>("send_agent_message", { request });
}

/** The user's Claude account (`claude_account`). */
export function getClaudeAccount(): Promise<ClaudeAccount> {
  return call<ClaudeAccount>("claude_account");
}

/** Signs in with the user's own account: opens the browser and resolves when they finished or cancelled. */
export function claudeSignIn(method: ClaudeSignInMethod): Promise<ClaudeAccount> {
  return call<ClaudeAccount>("claude_sign_in", { method });
}

/** Stops a sign-in that is waiting for the browser. */
export function cancelClaudeSignIn(): Promise<void> {
  return call<undefined>("cancel_claude_sign_in");
}

/** Signs out of Claude Code on this computer. */
export function claudeSignOut(): Promise<ClaudeAccount> {
  return call<ClaudeAccount>("claude_sign_out");
}
