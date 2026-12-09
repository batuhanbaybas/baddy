import { LoaderCircle, RefreshCw } from "lucide-react";
import { modelLabel } from "@/features/agent/lib/models";
import { useAgentModels } from "@/features/agent/model/useAgentModels";
import { useClaudeAccount } from "@/features/agent/model/useClaudeAccount";
import { Button, MultiSelectField, useErrorToast } from "@/shared/ui";
import type { Agent } from "@/shared/types";

/**
 * The models the user can pick in the message box. The list comes from the agent itself (with versions, e.g.
 * "Opus 5.5"); the user opens a select and ticks the ones to offer. Until they choose, the first three show.
 */
export function AgentModelsSection({ agent }: { agent: Agent }) {
  const isSignedIn = useClaudeAccount().data?.state === "signedIn";
  const { models, selectedIds, isFromAgent, isLoading, error, refresh, select } = useAgentModels(agent);
  useErrorToast(isLoading ? null : error, "Could not read the models from Claude, so the standard list is shown.");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h3 className="flex-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">Models</h3>
        {isSignedIn && (
          <Button variant="ghost" size="xs" isDisabled={isLoading} onPress={refresh}>
            <RefreshCw aria-hidden className={isLoading ? "animate-spin" : undefined} />
            Refresh
          </Button>
        )}
      </div>
      {isSignedIn ? (
        <MultiSelectField
          label="Models in the message box"
          description="Pick the models you want to choose from when you write to the agent. Three show until you pick."
          options={models.map((model) => ({ id: model.id, label: modelLabel(model) }))}
          value={selectedIds}
          onChange={select}
          minSelected={1}
        />
      ) : (
        <p className="text-sm text-muted-foreground">Sign in to see the models your account can use.</p>
      )}
      {isSignedIn && isLoading && !isFromAgent && (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
          Asking Claude which models you can use…
        </p>
      )}
    </div>
  );
}
