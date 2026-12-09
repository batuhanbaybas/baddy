import { LoaderCircle, RefreshCw } from "lucide-react";
import { modelLabel, visibleModels } from "@/features/agent/lib/models";
import { useAgentModels } from "@/features/agent/model/useAgentModels";
import { useClaudeAccount } from "@/features/agent/model/useClaudeAccount";
import { Button, Checkbox } from "@/shared/ui";
import type { Agent } from "@/shared/types";

/**
 * The models the user can pick in the message box. The list comes from the agent itself (with versions, e.g.
 * "Opus 5.5"); the user switches off the ones they never want to see. Nothing is switched off by default.
 */
export function AgentModelsSection({ agent }: { agent: Agent }) {
  const isSignedIn = useClaudeAccount().data?.state === "signedIn";
  const { models, hidden, isFromAgent, isLoading, error, refresh, toggle } = useAgentModels(agent);
  const shownCount = visibleModels(models, hidden).length;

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
      <p className="text-sm text-muted-foreground">
        {isSignedIn
          ? "Tick the models you want to choose from in the message box."
          : "Sign in to see the models your account can use."}
      </p>
      {isSignedIn && isLoading && !isFromAgent && (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
          Asking Claude which models you can use…
        </p>
      )}
      {isSignedIn && error && !isLoading && (
        <p role="alert" className="text-sm text-destructive">
          Could not read the models from Claude, so the standard list is shown. {error.message}
        </p>
      )}
      {isSignedIn && (
        <ul aria-label="Models" className="flex flex-col gap-3">
          {models.map((model) => {
            const isShown = !hidden.includes(model.id);
            return (
              <li key={model.id}>
                <Checkbox
                  isSelected={isShown}
                  // The message box always keeps at least one model.
                  isDisabled={isShown && shownCount === 1}
                  onChange={() => {
                    toggle(model.id);
                  }}
                  description={
                    model.id === "default" ? "Whatever your Claude account runs by default." : model.description
                  }
                >
                  {modelLabel(model)}
                </Checkbox>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
