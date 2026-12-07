import type { Agent, AgentMessage, AppError } from "@/shared/types";

export type AgentCatalog = { status: "ready"; agents: Agent[] } | { status: "error"; error: AppError };

/** What the user picked; missing or stale ids fall back to defaults in `resolveSelection`. */
export type AgentSelectionInput = { agentId?: string; modelId?: string };

export type AgentSelection = { agent: Agent; modelId: string };

/**
 * Resolves the user's pick against the current agent list: an unknown agent falls back to the first
 * agent, and an unknown (or missing) model falls back to that agent's default (first) model.
 */
export function resolveSelection(agents: readonly Agent[], input: AgentSelectionInput): AgentSelection | null {
  const agent = agents.find((candidate) => candidate.id === input.agentId) ?? agents[0];
  if (!agent) return null;
  const model = agent.models.find((candidate) => candidate.id === input.modelId) ?? agent.models[0];
  if (!model) return null;
  return { agent, modelId: model.id };
}

/** Builds the request for `send_agent_message`, or `null` when there is nothing valid to send. */
export function buildAgentMessage(selection: AgentSelection | null, draft: string): AgentMessage | null {
  const message = draft.trim();
  if (!selection || message.length === 0) return null;
  return { agentId: selection.agent.id, modelId: selection.modelId, message };
}
