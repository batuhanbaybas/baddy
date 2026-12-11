/** Exactly the same shapes as src-tauri/src/commands/agent.rs (camelCase). */

export type AgentModel = {
  /** Value passed to the agent (e.g. a CLI `--model` alias). */
  id: string;
  /** Label shown in the UI. */
  name: string;
  /** The agent's own note on the model, usually naming its version ("Opus 5.5 · Best for most tasks"); `null` in the built-in list. */
  description: string | null;
};

export type AgentMode = {
  /** Value passed to the agent (Claude Code's permission mode). */
  id: string;
  /** Label shown in the UI. */
  name: string;
  /** One plain sentence on what the mode means for the user. */
  description: string;
};

/** How the user connects an agent to their own account (baddy never sees a password or token). */
export type Connection =
  | { kind: "claude" }
  | {
      kind: "terminal";
      install: string;
      signIn: string;
      docsUrl: string;
      /** baddy can run the CLI's browser sign-in (a button on the Agents page). */
      canSignIn: boolean;
      /** baddy can ask the CLI whether the user is signed in. */
      canCheck: boolean;
    };

/** What an agent's own CLI says about the login; `unknown` when it cannot tell. */
export type LoginState = "signedIn" | "signedOut" | "unknown";

export type Agent = {
  id: string;
  name: string;
  /** Who makes it, e.g. "Anthropic". */
  maker: string;
  connection: Connection;
  /** The program that runs it was found on this computer. */
  installed: boolean;
  /** Never empty; the first model is the agent's default. */
  models: AgentModel[];
  /** Never empty; the first mode is the agent's default. */
  modes: AgentMode[];
};

export type AgentMessage = {
  /** The workspace whose conversation this message belongs to. */
  workspaceId: string;
  /** The project folder the agent works in. */
  projectPath: string;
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

export type ToolKind =
  "read" | "edit" | "delete" | "move" | "search" | "execute" | "think" | "fetch" | "switchMode" | "other";

export type ToolStatus = "pending" | "inProgress" | "completed" | "failed";

/** What a tool call produced that is worth showing. */
export type ToolOutput =
  { type: "text"; text: string } | { type: "diff"; path: string; oldText: string | null; newText: string };

export type PlanItem = { content: string; status: "pending" | "inProgress" | "completed" };

export type PermissionChoice = {
  optionId: string;
  name: string;
  kind: "allowOnce" | "allowAlways" | "rejectOnce" | "rejectAlways";
};

/** Something the agent did or asked while working on a message (streamed from `send_agent_message`). */
export type AgentEvent =
  | { type: "message"; messageId: string | null; text: string }
  | { type: "thought"; messageId: string | null; text: string }
  | { type: "toolCall"; id: string; title: string; kind: ToolKind; status: ToolStatus; content: ToolOutput[] }
  | {
      type: "toolUpdate";
      id: string;
      title: string | null;
      kind: ToolKind | null;
      status: ToolStatus | null;
      content: ToolOutput[] | null;
    }
  | { type: "plan"; entries: PlanItem[] }
  | { type: "permission"; requestId: string; toolCallId: string; title: string | null; options: PermissionChoice[] };

/** How a turn ended. */
export type TurnResult = {
  stopReason: "endTurn" | "maxTokens" | "maxTurnRequests" | "refusal" | "cancelled";
};
