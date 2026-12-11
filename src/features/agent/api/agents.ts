import { Channel } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import { call } from "@/lib/tauri";
import type {
  Agent,
  AgentEvent,
  AgentMessage,
  AgentModel,
  TurnResult,
  ClaudeAccount,
  ClaudeSignInMethod,
  LoginState,
} from "@/shared/types";

/** Agents the user can talk to, from Rust (`list_agents`). */
export function listAgents(): Promise<Agent[]> {
  return call<Agent[]>("list_agents");
}

/**
 * The models the agent itself offers, with their versions (`list_agent_models`). Starts the agent for a moment,
 * so the first call can take several seconds.
 */
export function listAgentModels(agentId: string): Promise<AgentModel[]> {
  return call<AgentModel[]>("list_agent_models", { agentId });
}

/**
 * Sends a message to the agent (`send_agent_message`). Resolves when the turn ends; what the agent does
 * meanwhile arrives through `onEvent`. Rejects with an `AppError`.
 */
export function sendAgentMessage(request: AgentMessage, onEvent: (event: AgentEvent) => void): Promise<TurnResult> {
  const channel = new Channel<AgentEvent>();
  channel.onmessage = onEvent;
  return call<TurnResult>("send_agent_message", { request, onEvent: channel });
}

/** The user's answer to a permission request: an offered option, or `null` to refuse. */
export function answerAgentPermission(workspaceId: string, requestId: string, optionId: string | null): Promise<void> {
  return call<undefined>("answer_agent_permission", { workspaceId, requestId, optionId });
}

/** Asks the agent to stop what it is doing in this workspace. */
export function cancelAgentTurn(workspaceId: string): Promise<void> {
  return call<undefined>("cancel_agent_turn", { workspaceId });
}

/** Ends the workspace's conversation; the next message starts a new one. */
export function resetAgentConversation(workspaceId: string): Promise<void> {
  return call<undefined>("reset_agent_conversation", { workspaceId });
}

/** The user's Claude account (`claude_account`). */
export function getClaudeAccount(): Promise<ClaudeAccount> {
  return call<ClaudeAccount>("claude_account");
}

/** Signs in with the user's own account: opens the browser and resolves when they finished or cancelled. */
export function claudeSignIn(method: ClaudeSignInMethod): Promise<ClaudeAccount> {
  return call<ClaudeAccount>("claude_sign_in", { method });
}

/** Whether the agent's own CLI says the user is signed in (`agent_login_status`). */
export function getAgentLogin(agentId: string): Promise<LoginState> {
  return call<LoginState>("agent_login_status", { agentId });
}

/** Runs the agent CLI's browser sign-in (`agent_sign_in`); resolves with the status afterwards. */
export function agentSignIn(agentId: string): Promise<LoginState> {
  return call<LoginState>("agent_sign_in", { agentId });
}

/** Stops a sign-in that is waiting for the browser. */
export function cancelClaudeSignIn(): Promise<void> {
  return call<undefined>("cancel_claude_sign_in");
}

/** Signs out of Claude Code on this computer. */
export function claudeSignOut(): Promise<ClaudeAccount> {
  return call<ClaudeAccount>("claude_sign_out");
}

/** Opens a web or mail link in the user's default app (Tauri opener plugin). */
export function openExternalLink(href: string): Promise<void> {
  return openUrl(href);
}
