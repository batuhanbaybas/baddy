import type { Agent } from "@/shared/types";

/** The mode the message box starts in: the one the user chose as default, else the agent's own first mode. */
export function defaultModeId(agent: Agent, stored: string | undefined): string | null {
  const chosen = agent.modes.find((mode) => mode.id === stored);
  return (chosen ?? agent.modes[0])?.id ?? null;
}
