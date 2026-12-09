import { queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/lib/tauri";
import { getClaudeAccount, listAgents } from "@/features/agent/api/agents";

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
