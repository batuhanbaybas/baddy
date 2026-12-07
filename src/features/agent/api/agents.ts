import { call } from "@/lib/tauri";
import type { Agent, AgentMessage } from "@/shared/types";

/** Agents the user can talk to, from Rust (`list_agents`). */
export function listAgents(): Promise<Agent[]> {
  return call<Agent[]>("list_agents");
}

/** Sends an instruction/feedback message to an agent (`send_agent_message`). Rejects with an `AppError`. */
export function sendAgentMessage(request: AgentMessage): Promise<void> {
  return call<undefined>("send_agent_message", { request });
}
