import { Bot } from "lucide-react";
import { agentProvider, CLAUDE_AGENT_ID } from "@/features/agent/lib/agentStatus";
import { AgentModelsSection } from "@/features/agent/ui/AgentModelsSection";
import { AgentModesSection } from "@/features/agent/ui/AgentModesSection";
import { ClaudeConnection } from "@/features/agent/ui/ClaudeConnection";
import type { Agent } from "@/shared/types";

/**
 * Everything about one agent: who it is, how it connects (each provider has its own way),
 * and what the message box offers for it (models and modes, the same for every agent).
 */
export function AgentDetail({ agent }: { agent: Agent }) {
  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Bot aria-hidden className="size-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="text-lg leading-none font-semibold">{agent.name}</h2>
          <p className="text-sm text-muted-foreground">{agentProvider(agent.id)}</p>
        </div>
      </header>
      {agent.id === CLAUDE_AGENT_ID && <ClaudeConnection />}
      <AgentModelsSection agent={agent} />
      <AgentModesSection agent={agent} />
    </div>
  );
}
