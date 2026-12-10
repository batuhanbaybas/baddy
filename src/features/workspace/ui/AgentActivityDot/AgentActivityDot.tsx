import { activityLabel, type AgentWorkState } from "@/features/agent";
import { cn } from "@/shared/lib";

export type AgentActivityDotProps = { activity: AgentWorkState | undefined; className?: string };

/** A small dot beside a workspace: pulsing while its agent works, solid when it waits for the user's answer. */
export function AgentActivityDot({ activity = "idle", className }: AgentActivityDotProps) {
  const label = activityLabel(activity);
  if (label === null) return null;
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn(
        "size-2 rounded-full",
        activity === "working" ? "animate-pulse bg-primary" : "bg-comment-issue",
        className,
      )}
    />
  );
}
