/** Exactly the same shapes as src-tauri/src/commands/agent.rs (camelCase). */

export type AgentModel = {
  /** Value passed to the agent (e.g. a CLI `--model` alias). */
  id: string;
  /** Label shown in the UI. */
  name: string;
};

export type AgentMode = {
  /** Value passed to the agent (Claude Code's permission mode). */
  id: string;
  /** Label shown in the UI. */
  name: string;
  /** One plain sentence on what the mode means for the user. */
  description: string;
};

export type Agent = {
  id: string;
  name: string;
  /** Never empty; the first model is the agent's default. */
  models: AgentModel[];
  /** Never empty; the first mode is the agent's default. */
  modes: AgentMode[];
};

export type AgentMessage = {
  agentId: string;
  modelId: string;
  modeId: string;
  message: string;
};

/** Which account Claude Code signs in with: a Claude subscription (Pro/Max/Team) or Anthropic Console API billing. */
export type ClaudeSignInMethod = "claudeai" | "console";

/** The user's own Claude account. baddy never sees a password or token; the login is Claude Code's own. */
export type ClaudeAccount = {
  state: "notInstalled" | "signedOut" | "signedIn";
  email: string | null;
  /** "Claude Pro", "Claude Max", "Anthropic Console"... */
  plan: string | null;
};
