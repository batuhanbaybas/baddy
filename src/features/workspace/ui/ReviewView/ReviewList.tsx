import { useState } from "react";
import { ChevronDown, ChevronRight, ClipboardCheck, FileDiff, GitBranch } from "lucide-react";
import { splitPath } from "@/features/workspace/lib/changes";
import { reviewProgress, reviewStateOf, splitByReview } from "@/features/workspace/lib/reviewed";
import { useProjectChanges } from "@/features/workspace/model/useProjectChanges";
import { useReviewActions, useReviewMarks } from "@/features/workspace/model/reviewedStore";
import { ReviewGroup, type ReviewRowItem } from "@/features/workspace/ui/ReviewView/ReviewGroup";
import type { LocalProject } from "@/shared/types";
import { Button, EmptyState } from "@/shared/ui";

export type ReviewListProps = {
  workspaceId: string;
  folder: LocalProject;
  currentFilePath: string | null;
  onOpenFile: (path: string) => void;
};

/** The changed files split into what still needs a look and what the user already reviewed. */
export function ReviewList({ workspaceId, folder, currentFilePath, onOpenFile }: ReviewListProps) {
  const { state } = useProjectChanges(folder.path);
  const marks = useReviewMarks(workspaceId);
  const { mark, unmark } = useReviewActions();
  const [showDone, setShowDone] = useState(false);

  if (state.status === "loading")
    return <p className="px-3 pt-3 text-xs text-muted-foreground">Looking for changes…</p>;
  if (state.status === "error") {
    return <EmptyState icon={<FileDiff aria-hidden />} title="Changes could not be read" description={state.message} />;
  }
  const { files, isGitRepo } = state.changes;
  if (!isGitRepo) {
    return (
      <EmptyState
        icon={<GitBranch aria-hidden />}
        title="Not a git repository"
        description="Review compares files with the last commit. Initialize git in this folder first."
      />
    );
  }
  if (files.length === 0) {
    return (
      <EmptyState
        icon={<ClipboardCheck aria-hidden />}
        title="Nothing to review"
        description="When the agent changes files, they show up here for you to check off."
      />
    );
  }

  const rows: ReviewRowItem[] = files.map((file) => {
    const { name, folder: directory } = splitPath(file.path);
    return { id: file.path, label: name, detail: directory, file, state: reviewStateOf(file, marks) };
  });
  const { todo, done } = splitByReview(rows);
  const progress = reviewProgress(files, marks);
  const toggle = (file: (typeof files)[number], isReviewed: boolean) => {
    if (isReviewed) unmark(workspaceId, [file.path]);
    else mark(workspaceId, [file]);
  };
  const groupProps = { currentFilePath, onOpenFile, onToggle: toggle };

  return (
    <>
      <p className="px-3 pt-3 text-xs font-medium">
        {progress.reviewed} of {progress.total} {progress.total === 1 ? "file" : "files"} reviewed
      </p>
      <div
        role="progressbar"
        aria-label="Review progress"
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-valuenow={progress.reviewed}
        className="mx-3 mt-1.5 h-1 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full bg-primary"
          style={{ width: `${String((progress.reviewed / progress.total) * 100)}%` }}
        />
      </div>
      {todo.length > 0 ? (
        <ReviewGroup
          {...groupProps}
          label={`Files to review in ${folder.name}`}
          items={todo}
          header={
            <div className="flex h-8 items-center gap-1.5 pr-1 pl-2.5 text-xs font-medium">
              <span className="min-w-0 flex-1 truncate">
                To review <span className="font-normal text-muted-foreground">· {todo.length}</span>
              </span>
              <Button
                variant="ghost"
                size="xs"
                onPress={() => {
                  mark(
                    workspaceId,
                    todo.map((row) => row.file),
                  );
                }}
              >
                Mark all
              </Button>
            </div>
          }
        />
      ) : (
        <p className="px-3 pt-3 text-xs text-muted-foreground">Everything is reviewed. Nice work.</p>
      )}
      {done.length > 0 && (
        <>
          <div className="mx-2 mt-2 flex h-8 items-center gap-1.5 pr-1 pl-1 text-xs font-medium">
            <Button
              variant="ghost"
              size="xs"
              aria-expanded={showDone}
              onPress={() => {
                setShowDone((shown) => !shown);
              }}
            >
              {showDone ? <ChevronDown aria-hidden /> : <ChevronRight aria-hidden />}
              Reviewed <span className="font-normal text-muted-foreground">· {done.length}</span>
            </Button>
          </div>
          {showDone && (
            <ReviewGroup {...groupProps} label={`Reviewed files in ${folder.name}`} items={done} header={null} />
          )}
        </>
      )}
    </>
  );
}
