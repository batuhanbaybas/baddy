import type { UpcomingAgent } from "@/features/agent/lib/agentStatus";
import { AgentHeader } from "@/features/agent/ui/AgentHeader";
import { SettingsSection, StatusBadge } from "@/shared/ui";

const sections = [
  { title: "Connection", description: "How baddy reaches the agent." },
  { title: "Models", description: "The models you can choose in the message box." },
  { title: "Modes", description: "How much the agent may do without asking." },
];

/** The page of an agent that is planned but not supported yet: the same sections, empty for now. */
export function UpcomingAgentDetail({ agent }: { agent: UpcomingAgent }) {
  return (
    <div className="flex flex-col gap-4">
      <AgentHeader name={agent.name} maker={agent.maker} />
      <StatusBadge tone="neutral" label="Coming soon" />
      {sections.map((section) => (
        <SettingsSection key={section.title} title={section.title} description={section.description}>
          <p className="text-sm text-muted-foreground">Available once {agent.name} is supported.</p>
        </SettingsSection>
      ))}
    </div>
  );
}
