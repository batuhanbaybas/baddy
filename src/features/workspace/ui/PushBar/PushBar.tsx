import { ArrowUp } from "lucide-react";
import { pushHint, pushLabel } from "@/features/workspace/lib/git";
import type { SyncState } from "@/shared/types";
import { Button } from "@/shared/ui";

export type PushBarProps = {
  /** `null` until the status is read. */
  sync: SyncState | null;
  isPushing: boolean;
  onPush: () => void;
};

/**
 * The last step of the loop, right under the commit box: when commits are only on this computer, a full-width
 * Push button says how many and where they go. Nothing shows when there is nothing to push or no remote.
 */
export function PushBar({ sync, isPushing, onPush }: PushBarProps) {
  const label = sync === null ? null : pushLabel(sync);
  if (sync === null || label === null) return null;
  return (
    <div className="flex flex-col gap-1.5 border-t p-2">
      <Button size="sm" isDisabled={isPushing} onPress={onPush}>
        <ArrowUp aria-hidden />
        {isPushing ? "Pushing…" : label}
      </Button>
      <p className="text-center text-xs text-muted-foreground">{pushHint(sync)}</p>
    </div>
  );
}
