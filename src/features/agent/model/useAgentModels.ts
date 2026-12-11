import { useQueries, useQuery } from "@tanstack/react-query";
import { agentModelsQueryOptions } from "@/features/agent/api/queries";
import { agentReady } from "@/features/agent/lib/agentStatus";
import { agentsForPicker, availableModels, shownModels } from "@/features/agent/lib/models";
import { useModelPreferences } from "@/features/agent/model/modelPreferences";
import { useClaudeAccount } from "@/features/agent/model/useClaudeAccount";
import type { Agent, AgentModel, AppError } from "@/shared/types";

/** The agents with the model lists the message box should offer (the agent's own, narrowed to the ones the user chose). */
export function useAgentsForPicker(agents: readonly Agent[], selectedAgentId: string | null): Agent[] {
  const claude = useClaudeAccount().data;
  // Reading a list starts the agent, so only the agent the message box uses is asked.
  const lists = useQueries({
    queries: agents.map((agent) =>
      agentModelsQueryOptions(agent.id, agentReady(agent, claude) && agent.id === (selectedAgentId ?? agents[0]?.id)),
    ),
  });
  const chosen = useModelPreferences((state) => state.chosen);
  const discovered: Record<string, AgentModel[] | undefined> = {};
  agents.forEach((agent, index) => {
    discovered[agent.id] = lists[index]?.data;
  });
  return agentsForPicker(agents, discovered, chosen);
}

export type AgentModelList = {
  /** Every model the agent offers (the built-in list until the agent has answered). */
  models: AgentModel[];
  /** The ids of the models the message box offers. */
  selectedIds: string[];
  /** `true` once the models came from the agent itself; before that (or when it failed) the built-in list is shown. */
  isFromAgent: boolean;
  isLoading: boolean;
  error: AppError | null;
  refresh: () => void;
  /** Replaces the selection; an empty one is ignored (one model always stays on). */
  select: (ids: string[]) => void;
};

/** What the Agents page needs to let the user choose the models: the full list and the selection. */
export function useAgentModels(agent: Agent | undefined): AgentModelList {
  const claude = useClaudeAccount().data;
  const query = useQuery(agentModelsQueryOptions(agent?.id ?? "", agent !== undefined && agentReady(agent, claude)));
  const chosen = useModelPreferences((state) => state.chosen[agent?.id ?? ""]);
  const choose = useModelPreferences((state) => state.choose);
  const models = availableModels(agent?.models ?? [], query.data);
  return {
    models,
    selectedIds: shownModels(models, chosen).map((model) => model.id),
    isFromAgent: query.data !== undefined && query.data.length > 0,
    isLoading: query.isFetching,
    error: query.error,
    refresh: () => {
      void query.refetch();
    },
    select: (ids) => {
      if (agent) choose(agent.id, models, ids);
    },
  };
}
