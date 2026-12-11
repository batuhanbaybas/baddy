import { LoaderCircle, RefreshCw } from "lucide-react";
import { agentReady } from "@/features/agent/lib/agentStatus";
import { modelLabel } from "@/features/agent/lib/models";
import { useAgentModels } from "@/features/agent/model/useAgentModels";
import { useClaudeAccount } from "@/features/agent/model/useClaudeAccount";
import { Button, MultiSelectField, SettingsSection, useErrorToast } from "@/shared/ui";
import type { Agent } from "@/shared/types";

/**
 * The models the user can pick in the message box. The list comes from the agent itself (with versions, e.g.
 * "Opus 5.5"); the user opens a select and ticks the ones to offer. Until they choose, the first three show.
 */
export function AgentModelsSection({ agent }: { agent: Agent }) {
  const isSignedIn = agentReady(agent, useClaudeAccount().data);
  const { models, selectedIds, isFromAgent, isLoading, error, refresh, select } = useAgentModels(agent);
  useErrorToast(
    isLoading ? null : error,
    `Could not read the models from ${agent.name}, so the standard list is shown.`,
  );

  return (
    <SettingsSection
      title="Models"
      description="The models you can choose in the message box."
      action={
        isSignedIn && (
          <Button variant="ghost" size="xs" isDisabled={isLoading} onPress={refresh}>
            <RefreshCw aria-hidden className={isLoading ? "animate-spin" : undefined} />
            Refresh
          </Button>
        )
      }
    >
      {isSignedIn ? (
        <MultiSelectField
          label="Show in the message box"
          description="Three show until you pick your own. At least one stays on."
          options={models.map((model) => ({ id: model.id, label: modelLabel(model) }))}
          value={selectedIds}
          onChange={select}
          minSelected={1}
        />
      ) : (
        <p className="text-sm text-muted-foreground">Connect the agent to see the models your account can use.</p>
      )}
      {isSignedIn && isLoading && !isFromAgent && (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
          Asking {agent.name} which models you can use…
        </p>
      )}
    </SettingsSection>
  );
}
