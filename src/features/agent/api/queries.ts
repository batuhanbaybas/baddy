import { queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/lib/tauri";
import { getAgentLogin, getClaudeAccount, listAgentModels, listAgents } from "@/features/agent/api/agents";

/** The agents Rust offers, with whether each one's program is installed. Re-read when the window regains focus, which is when the user comes back from installing one. */
export function agentsQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.agents(),
    queryFn: listAgents,
  });
}

/** The Claude account. Re-read when the window regains focus, which is when the user comes back from the browser. */
export function claudeAccountQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.claudeAccount(),
    queryFn: getClaudeAccount,
  });
}

/** What an agent's CLI says about the login. Only asked for agents that have a status command (`enabled`). */
export function agentLoginQueryOptions(agentId: string, enabled: boolean) {
  return queryOptions({
    queryKey: queryKeys.agentLogin(agentId),
    queryFn: () => getAgentLogin(agentId),
    enabled,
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
