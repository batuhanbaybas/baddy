/** Exactly the same shapes as src-tauri/src/commands/agent.rs (camelCase). */

export type AgentModel = {
  /** Value passed to the agent (e.g. a CLI `--model` alias). */
  id: string;
  /** Label shown in the UI. */
  name: string;
};

export type Agent = {
  id: string;
  name: string;
  /** Never empty; the first model is the agent's default. */
  models: AgentModel[];
};

export type AgentMessage = {
  agentId: string;
  modelId: string;
  message: string;
};
