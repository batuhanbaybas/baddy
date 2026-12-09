import { create } from "zustand";
import { persist } from "zustand/middleware";
import { normalizeChoice, parseChosenModels } from "@/features/agent/lib/models";
import type { AgentModel } from "@/shared/types";

type ModelPreferences = {
  /** The agent the user chose on the Agents page; the message box talks to it. `null` = the first agent. */
  agentId: string | null;
  setAgentId: (agentId: string) => void;
  /** Per agent, the model ids the user chose for the message box. No entry = the default (the first three). */
  chosen: Record<string, string[]>;
  choose: (agentId: string, models: readonly AgentModel[], ids: readonly string[]) => void;
};

/** Which agent and which models the user wants in the message box. Persisted in localStorage. */
export const useModelPreferences = create<ModelPreferences>()(
  persist(
    (set) => ({
      agentId: null,
      setAgentId: (agentId) => {
        set({ agentId });
      },
      chosen: {},
      choose: (agentId, models, ids) => {
        const kept = normalizeChoice(models, ids);
        // One model always stays on: an empty choice changes nothing.
        if (kept === null) return;
        set((state) => ({ chosen: { ...state.chosen, [agentId]: kept } }));
      },
    }),
    {
      name: "baddy:agent-models",
      version: 1,
      partialize: ({ agentId, chosen }) => ({ agentId, chosen }),
      merge: (persisted, current) => {
        if (typeof persisted !== "object" || persisted === null) return current;
        const agentId: unknown = Reflect.get(persisted, "agentId");
        return {
          ...current,
          agentId: typeof agentId === "string" ? agentId : null,
          // An older version stored the switched-off models ("hidden"); that is ignored on purpose.
          chosen: parseChosenModels(Reflect.get(persisted, "chosen")),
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
