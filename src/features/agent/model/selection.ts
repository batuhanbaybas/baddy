import type { Agent, AgentMessage, AppError } from "@/shared/types";

export type AgentCatalog =
  { status: "loading" } | { status: "ready"; agents: Agent[] } | { status: "error"; error: AppError };

/** The part of the agents query that `catalogFromQuery` reads (a `useQuery` result fits). */
export type AgentsQueryLike =
  { status: "pending" } | { status: "success"; data: Agent[] } | { status: "error"; error: AppError };

/** The agent list as the UI shows it: still loading, ready, or the error Rust (or the missing backend) gave. */
export function catalogFromQuery(query: AgentsQueryLike): AgentCatalog {
  if (query.status === "success") return { status: "ready", agents: query.data };
  if (query.status === "error") return { status: "error", error: query.error };
  return { status: "loading" };
}

/** What the user picked; missing or stale ids fall back to defaults in `resolveSelection`. */
export type AgentSelectionInput = { agentId?: string; modelId?: string; modeId?: string };

export type AgentSelection = { agent: Agent; modelId: string; modeId: string };

/**
 * Resolves the user's pick against the current agent list: an unknown agent falls back to the first
 * agent, and an unknown (or missing) model or mode falls back to that agent's default (first) one.
 */
export function resolveSelection(agents: readonly Agent[], input: AgentSelectionInput): AgentSelection | null {
  const agent = agents.find((candidate) => candidate.id === input.agentId) ?? agents[0];
  if (!agent) return null;
  const model = agent.models.find((candidate) => candidate.id === input.modelId) ?? agent.models[0];
  if (!model) return null;
  const mode = agent.modes.find((candidate) => candidate.id === input.modeId) ?? agent.modes[0];
  if (!mode) return null;
  return { agent, modelId: model.id, modeId: mode.id };
}

/** Where a message goes: the workspace's conversation, with the agent working in its project folder. */
export type AgentTarget = { workspaceId: string; projectPath: string };

/** Builds the request for `send_agent_message`, or `null` when there is nothing valid to send. */
export function buildAgentMessage(
  selection: AgentSelection | null,
  draft: string,
  target: AgentTarget | null,
): AgentMessage | null {
  const message = draft.trim();
  if (!selection || !target || message.length === 0) return null;
  return {
    workspaceId: target.workspaceId,
    projectPath: target.projectPath,
    agentId: selection.agent.id,
    modelId: selection.modelId,
    modeId: selection.modeId,
    message,
  };
}
