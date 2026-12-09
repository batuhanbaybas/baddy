import { defaultModeId } from "@/features/agent/lib/modes";
import { useModelPreferences } from "@/features/agent/model/modelPreferences";
import { OptionCardGroup, SettingsSection } from "@/shared/ui";
import type { Agent } from "@/shared/types";

/** Which mode the message box starts in; the user can still change it for each message. */
export function AgentModesSection({ agent }: { agent: Agent }) {
  const stored = useModelPreferences((state) => state.defaultModes[agent.id]);
  const setDefaultMode = useModelPreferences((state) => state.setDefaultMode);
  const selected = defaultModeId(agent, stored);

  return (
    <SettingsSection
      title="Default mode"
      description="How much the agent may do without asking. The message box starts here; you can change it per message."
    >
      {selected !== null && (
        <OptionCardGroup
          label="Default mode"
          hideLabel
          options={agent.modes.map((mode) => ({ id: mode.id, title: mode.name, description: mode.description }))}
          value={selected}
          onChange={(modeId) => {
            setDefaultMode(agent.id, modeId);
          }}
        />
      )}
    </SettingsSection>
  );
}
