import { queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/lib/tauri";
import { getClaudeAccount, listAgentModels, listAgents } from "@/features/agent/api/agents";

/** The agents Rust offers. They rarely change, so the list is not re-read on focus; a failure (e.g. a plain browser without the Tauri backend) is retried then. */
export function agentsQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.agents(),
    queryFn: listAgents,
    staleTime: Infinity,
  });
}

/** The Claude account. Re-read when the window regains focus, which is when the user comes back from the browser. */
export function claudeAccountQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.claudeAccount(),
    queryFn: getClaudeAccount,
  });
}

/**
 * The models an agent offers, read from the agent itself. Only read once the user is signed in (`enabled`), kept
 * for the whole run (it starts the agent), and read again only when the user asks.
 */
export function agentModelsQueryOptions(agentId: string, enabled: boolean) {
  return queryOptions({
    queryKey: queryKeys.agentModels(agentId),
    queryFn: () => listAgentModels(agentId),
    enabled,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
  });
}
