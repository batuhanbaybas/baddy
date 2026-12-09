import { create } from "zustand";
import { persist } from "zustand/middleware";
import { parseHiddenModels, toggleHidden } from "@/features/agent/lib/models";
import type { AgentModel } from "@/shared/types";

type ModelPreferences = {
  /** The agent the user chose on the Agents page; the message box talks to it. `null` = the first agent. */
  agentId: string | null;
  setAgentId: (agentId: string) => void;
  /** Per agent, the model ids the user switched off in the message box. New models show by default. */
  hidden: Record<string, string[]>;
  toggle: (agentId: string, models: readonly AgentModel[], modelId: string) => void;
};

/** Which models the user wants in the message box. Persisted in localStorage. */
export const useModelPreferences = create<ModelPreferences>()(
  persist(
    (set) => ({
      agentId: null,
      setAgentId: (agentId) => {
        set({ agentId });
      },
      hidden: {},
      toggle: (agentId, models, modelId) => {
        set((state) => ({
          hidden: { ...state.hidden, [agentId]: toggleHidden(models, state.hidden[agentId] ?? [], modelId) },
        }));
      },
    }),
    {
      name: "baddy:agent-models",
      version: 1,
      partialize: ({ agentId, hidden }) => ({ agentId, hidden }),
      merge: (persisted, current) => {
        if (typeof persisted !== "object" || persisted === null) return current;
        const agentId: unknown = Reflect.get(persisted, "agentId");
        return {
          ...current,
          agentId: typeof agentId === "string" ? agentId : null,
          hidden: parseHiddenModels(Reflect.get(persisted, "hidden")),
        };
      },
    },
  ),
);

/** The agent the user chose (`null` until they did; the first agent is used then). */
export function useSelectedAgentId(): string | null {
  return useModelPreferences((state) => state.agentId);
}

export function useSetSelectedAgent(): (agentId: string) => void {
  return useModelPreferences((state) => state.setAgentId);
}
