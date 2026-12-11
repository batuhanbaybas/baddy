import { AgentHeader } from "@/features/agent/ui/AgentHeader";
import { AgentModelsSection } from "@/features/agent/ui/AgentModelsSection";
import { AgentModesSection } from "@/features/agent/ui/AgentModesSection";
import { ClaudeConnection } from "@/features/agent/ui/ClaudeConnection";
import { TerminalConnection } from "@/features/agent/ui/TerminalConnection";
import type { Agent } from "@/shared/types";

/**
 * Everything about one agent: who it is, how it connects (each provider has its own way),
 * and what the message box offers for it (models and modes, the same for every agent).
 */
export function AgentDetail({ agent }: { agent: Agent }) {
  return (
    <div className="flex flex-col gap-4">
      <AgentHeader name={agent.name} maker={agent.maker} />
      {agent.connection.kind === "claude" ? (
        <ClaudeConnection />
      ) : (
        <TerminalConnection
          agentId={agent.id}
          name={agent.name}
          installed={agent.installed}
          connection={agent.connection}
        />
      )}
      <AgentModelsSection agent={agent} />
      <AgentModesSection agent={agent} />
    </div>
  );
}
