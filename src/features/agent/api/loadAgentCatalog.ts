import { toAppError } from "@/lib/tauri";
import type { AgentCatalog } from "@/features/agent/model/selection";
import { listAgents } from "./agents";

/**
 * Loads the agent list for a route loader. Never throws: a failure (e.g. running in a plain browser
 * without the Tauri backend) becomes an `error` state, so the workbench still renders.
 */
export async function loadAgentCatalog(): Promise<AgentCatalog> {
  try {
    return { status: "ready", agents: await listAgents() };
  } catch (error: unknown) {
    return { status: "error", error: toAppError(error) };
  }
}
