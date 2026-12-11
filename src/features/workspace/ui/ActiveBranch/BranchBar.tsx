import { ArrowUp, GitBranch } from "lucide-react";
import { pushLabel } from "@/features/workspace/lib/git";
import type { SyncState } from "@/shared/types";
import { Button } from "@/shared/ui";

export type BranchBarProps = {
  branch: string;
  /** `null` until the status is read. */
  sync: SyncState | null;
  isPushing: boolean;
  onPush: () => void;
};

/** The branch name, with a Push button while commits wait to be sent (or the branch is not published yet). */
export function BranchBar({ branch, sync, isPushing, onPush }: BranchBarProps) {
  const label = sync === null ? null : pushLabel(sync);
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <p
        title={`Current branch: ${branch}`}
        className="flex h-6 max-w-48 min-w-0 items-center gap-1.5 rounded-md border bg-muted px-2 text-xs font-medium"
      >
        <GitBranch aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="sr-only">Current branch: </span>
        <span className="truncate">{branch}</span>
      </p>
      {label !== null && (
        <Button size="xs" variant="outline" isDisabled={isPushing} onPress={onPush}>
          <ArrowUp aria-hidden />
          {isPushing ? "Pushing…" : label}
        </Button>
      )}
    </div>
  );
}
