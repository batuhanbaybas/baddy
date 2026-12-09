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

/** How many models the message box offers until the user chooses their own. */
export const DEFAULT_SHOWN_MODELS = 3;

/**
 * The models the message box offers: the ones the user chose (in the agent's own order), or the first
 * `DEFAULT_SHOWN_MODELS` until they chose. Never empty while `models` is not (a choice that matches nothing
 * any more, e.g. a model the agent dropped, falls back to the default).
 */
export function shownModels(models: readonly AgentModel[], chosen: readonly string[] | undefined): AgentModel[] {
  const picked = chosen === undefined ? [] : models.filter((model) => chosen.includes(model.id));
  return picked.length > 0 ? picked : models.slice(0, DEFAULT_SHOWN_MODELS);
}

/** The ids to keep after the user changed the selection: in list order, unknown ids dropped; `null` when none is left. */
export function normalizeChoice(models: readonly AgentModel[], ids: readonly string[]): string[] | null {
  const kept = models.filter((model) => ids.includes(model.id)).map((model) => model.id);
  return kept.length > 0 ? kept : null;
}

/** The agents as the message box offers them: each with its own model list, narrowed to the chosen models. */
export function agentsForPicker(
  agents: readonly Agent[],
  discovered: Readonly<Record<string, readonly AgentModel[] | undefined>>,
  chosen: Readonly<Record<string, readonly string[] | undefined>>,
): Agent[] {
  return agents.map((agent) => ({
    ...agent,
    models: shownModels(availableModels(agent.models, discovered[agent.id]), chosen[agent.id]),
  }));
}

/** Reads untrusted persisted data into a record of strings per agent (the default mode of each). */
export function parseStringRecord(persisted: unknown): Record<string, string> {
  if (typeof persisted !== "object" || persisted === null) return {};
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(persisted)) {
    if (typeof value === "string") result[key] = value;
  }
  return result;
}

/** Reads untrusted persisted data (localStorage can hold anything) into the chosen model ids per agent. */
export function parseChosenModels(persisted: unknown): Record<string, string[]> {
  if (typeof persisted !== "object" || persisted === null) return {};
  const result: Record<string, string[]> = {};
  for (const [agentId, ids] of Object.entries(persisted)) {
    if (Array.isArray(ids) && ids.every((id): id is string => typeof id === "string")) result[agentId] = ids;
  }
  return result;
}
