import { SettingsSection } from "@/shared/ui";
import type { Agent } from "@/shared/types";

/** What the agent may do on its own, as the message box's Mode picker offers it (read-only; picked per message). */
export function AgentModesSection({ agent }: { agent: Agent }) {
  return (
    <SettingsSection title="Modes" description="How much the agent may do without asking. You pick one per message.">
      <ul className="flex flex-col divide-y">
        {agent.modes.map((mode) => (
          <li key={mode.id} className="flex flex-col gap-0.5 py-2 text-sm first:pt-0 last:pb-0">
            <span className="font-medium">{mode.name}</span>
            <span className="text-muted-foreground">{mode.description}</span>
          </li>
        ))}
      </ul>
    </SettingsSection>
  );
}
