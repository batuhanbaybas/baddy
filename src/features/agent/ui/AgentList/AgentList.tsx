import { Bot } from "lucide-react";
import { agentStatus } from "@/features/agent/lib/agentStatus";
import { useClaudeAccount } from "@/features/agent/model/useClaudeAccount";
import { OptionCardGroup, StatusBadge } from "@/shared/ui";
import type { Agent } from "@/shared/types";

export type AgentListProps = {
  agents: readonly Agent[];
  selectedId: string;
  onSelect: (id: string) => void;
};

/**
 * Every agent as a card with its state (connected, installed or not installed). The selected card is the one
 * shown on the right, and the one the message box uses.
 */
export function AgentList({ agents, selectedId, onSelect }: AgentListProps) {
  const claude = useClaudeAccount().data;
  return (
    <OptionCardGroup
      label="Agents"
      hideLabel
      options={agents.map((agent) => {
        const status = agentStatus(agent, claude);
        return {
          id: agent.id,
          title: agent.name,
          description: agent.maker,
          icon: <Bot aria-hidden />,
          end: <StatusBadge tone={status.tone} label={status.label} />,
        };
      })}
      value={selectedId}
      onChange={onSelect}
    />
  );
}
