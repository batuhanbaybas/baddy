import type { Agent, AgentModel } from "@/shared/types";

/** The part of a model's note before the first " · " ("Opus 5.5 · Best for most tasks" → "Opus 5.5"). */
function versionOf(description: string | null): string | null {
  const head = description?.split("·")[0]?.trim();
  return head === undefined || head === "" ? null : head;
}

/**
 * The label for the picker. The agent's "default" entry follows the account, so on its own it says nothing:
 * the agent's note names the model it runs, and that is what the user wants to see ("Default (Opus 5.5)").
 */
export function modelLabel(model: AgentModel): string {
  if (model.id !== "default") return model.name;
  const version = versionOf(model.description);
  return version === null ? model.name : `Default (${version})`;
}

/** The models to offer: the agent's own list once it is known, else the built-in one. */
export function availableModels(builtIn: readonly AgentModel[], discovered: readonly AgentModel[] | undefined) {
  return discovered && discovered.length > 0 ? [...discovered] : [...builtIn];
}

/** `models` without the ones the user switched off; never empty (a list with everything off shows the first). */
export function visibleModels(models: readonly AgentModel[], hidden: readonly string[]): AgentModel[] {
  const shown = models.filter((model) => !hidden.includes(model.id));
  const first = models[0];
  return shown.length > 0 || !first ? shown : [first];
}

/** The hidden ids after the user switched `id` on or off; the last model on the list cannot be switched off. */
export function toggleHidden(models: readonly AgentModel[], hidden: readonly string[], id: string): string[] {
  if (hidden.includes(id)) return hidden.filter((other) => other !== id);
  const stillShown = models.filter((model) => model.id !== id && !hidden.includes(model.id));
  return stillShown.length === 0 ? [...hidden] : [...hidden, id];
}

/** The agents as the message box offers them: each with its own model list, without the models switched off. */
export function agentsForPicker(
  agents: readonly Agent[],
  discovered: Readonly<Record<string, readonly AgentModel[] | undefined>>,
  hidden: Readonly<Record<string, readonly string[] | undefined>>,
): Agent[] {
  return agents.map((agent) => ({
    ...agent,
    models: visibleModels(availableModels(agent.models, discovered[agent.id]), hidden[agent.id] ?? []),
  }));
}

/** Reads untrusted persisted data (localStorage can hold anything) into the hidden model ids per agent. */
export function parseHiddenModels(persisted: unknown): Record<string, string[]> {
  if (typeof persisted !== "object" || persisted === null) return {};
  const result: Record<string, string[]> = {};
  for (const [agentId, ids] of Object.entries(persisted)) {
    if (Array.isArray(ids) && ids.every((id): id is string => typeof id === "string")) result[agentId] = ids;
  }
  return result;
}
