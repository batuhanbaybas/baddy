import { Bot } from "lucide-react";
import { agentProvider, agentStatus } from "@/features/agent/lib/agentStatus";
import { useClaudeAccount } from "@/features/agent/model/useClaudeAccount";
import { OptionCardGroup, StatusBadge } from "@/shared/ui";
import type { Agent } from "@/shared/types";

export type AgentListProps = {
  agents: readonly Agent[];
  selectedId: string;
  onSelect: (id: string) => void;
};

/**
 * Every agent as a card with its state.
 * The selected card is the one shown on the right.
 */
export function AgentList({ agents, selectedId, onSelect }: AgentListProps) {
  const claude = useClaudeAccount().data;
  return (
    <OptionCardGroup
      label="Agents"
      hideLabel
      options={[
        ...agents.map((agent) => {
          const status = agentStatus(agent.id, claude);
          return {
            id: agent.id,
            title: agent.name,
            description: agentProvider(agent.id),
            icon: <Bot aria-hidden />,
            end: <StatusBadge tone={status.tone} label={status.label} />,
          };
        }),
      ]}
      value={selectedId}
      onChange={onSelect}
    />
  );
}
