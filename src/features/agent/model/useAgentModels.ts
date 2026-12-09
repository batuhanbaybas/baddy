import { useQueries, useQuery } from "@tanstack/react-query";
import { agentModelsQueryOptions } from "@/features/agent/api/queries";
import { agentsForPicker, availableModels } from "@/features/agent/lib/models";
import { useModelPreferences } from "@/features/agent/model/modelPreferences";
import { useClaudeAccount } from "@/features/agent/model/useClaudeAccount";
import type { Agent, AgentModel, AppError } from "@/shared/types";

/** The agents with the model lists the message box should offer (the agent's own, minus the ones switched off). */
export function useAgentsForPicker(agents: readonly Agent[]): Agent[] {
  const isSignedIn = useClaudeAccount().data?.state === "signedIn";
  const lists = useQueries({ queries: agents.map((agent) => agentModelsQueryOptions(agent.id, isSignedIn)) });
  const hidden = useModelPreferences((state) => state.hidden);
  const discovered: Record<string, AgentModel[] | undefined> = {};
  agents.forEach((agent, index) => {
    discovered[agent.id] = lists[index]?.data;
  });
  return agentsForPicker(agents, discovered, hidden);
}

export type AgentModelList = {
  /** Every model the agent offers (the built-in list until the agent has answered). */
  models: AgentModel[];
  hidden: readonly string[];
  /** `true` once the models came from the agent itself; before that (or when it failed) the built-in list is shown. */
  isFromAgent: boolean;
  isLoading: boolean;
  error: AppError | null;
  refresh: () => void;
  toggle: (modelId: string) => void;
};

/** What the Agents page needs to let the user choose the models: the full list and the switches. */
export function useAgentModels(agent: Agent | undefined): AgentModelList {
  const isSignedIn = useClaudeAccount().data?.state === "signedIn";
  const query = useQuery(agentModelsQueryOptions(agent?.id ?? "", isSignedIn && agent !== undefined));
  const hidden = useModelPreferences((state) => state.hidden[agent?.id ?? ""]) ?? [];
  const toggleIn = useModelPreferences((state) => state.toggle);
  const models = availableModels(agent?.models ?? [], query.data);
  return {
    models,
    hidden,
    isFromAgent: query.data !== undefined && query.data.length > 0,
    isLoading: query.isFetching,
    error: query.error,
    refresh: () => {
      void query.refetch();
    },
    toggle: (modelId) => {
      if (agent) toggleIn(agent.id, models, modelId);
    },
  };
}
