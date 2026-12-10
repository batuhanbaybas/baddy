import { CircleCheck, Circle } from "lucide-react";
import { reviewStateOf } from "@/features/workspace/lib/reviewed";
import { useReviewActions, useReviewMarks } from "@/features/workspace/model/reviewedStore";
import { useProjectChanges } from "@/features/workspace/model/useProjectChanges";
import { Button } from "@/shared/ui";

export type ReviewedButtonProps = {
  workspaceId: string;
  projectPath: string;
  /** The open file, relative to the project root. */
  path: string;
};

/**
 * "Mark as reviewed" for the open file, next to Save, so the user can check a file off without leaving it.
 * Only files the agent changed can be reviewed; for any other file nothing is shown.
 */
export function ReviewedButton({ workspaceId, projectPath, path }: ReviewedButtonProps) {
  const { state } = useProjectChanges(projectPath);
  const marks = useReviewMarks(workspaceId);
  const { mark, unmark } = useReviewActions();
  if (state.status !== "loaded") return null;
  const file = state.changes.files.find((change) => change.path === path);
  if (!file) return null;

  const isReviewed = reviewStateOf(file, marks) === "reviewed";
  return (
    <Button
      variant={isReviewed ? "secondary" : "outline"}
      size="sm"
      aria-pressed={isReviewed}
      onPress={() => {
        if (isReviewed) unmark(workspaceId, [path]);
        else mark(workspaceId, [file]);
      }}
    >
      {isReviewed ? <CircleCheck aria-hidden className="!text-primary" /> : <Circle aria-hidden />}
      {isReviewed ? "Reviewed" : "Mark reviewed"}
    </Button>
  );
}
