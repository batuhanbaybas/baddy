import { useQuery } from "@tanstack/react-query";
import { agentsQueryOptions } from "@/features/agent/api/queries";
import { catalogFromQuery, type AgentCatalog } from "@/features/agent/model/selection";

/** The agents Rust offers (`list_agents`), through the query cache. */
export function useAgentCatalog(): AgentCatalog {
  return catalogFromQuery(useQuery(agentsQueryOptions()));
}
