import { useEffect, useState } from "react";
import { isDesktopApp, toAppError } from "@/lib/tauri";
import { loadReview, saveReview } from "@/features/review/api/review";
import { parseReviewFile, toReviewFile } from "@/features/review/lib/reviewFile";
import { useCommentsStore } from "@/features/review/model/comments";
import type { AppError, Comment } from "@/shared/types";

/** How long after the last change the review is written. */
const SAVE_DELAY_MS = 300;

/**
 * Loads the workspace's saved comments when it becomes active, and writes them back (debounced) whenever
 * they change. Nothing is written until the load succeeded, so a file that could not be read is never
 * replaced by an empty one. Returns the last load or save failure, or `null`.
 */
export function useReviewPersistence(workspaceId: string | null, projectPath: string | null): AppError | null {
  const [failure, setFailure] = useState<{ key: string; error: AppError } | null>(null);
  const key = workspaceId === null || projectPath === null ? null : `${workspaceId}\u0000${projectPath}`;

  useEffect(() => {
    if (workspaceId === null || projectPath === null || key === null || !isDesktopApp()) return;
    let cancelled = false;
    let timer: number | undefined;
    let ready = false;
    let createdAt = new Date().toISOString();
    // What is on disk (or `null` when nothing was ever written), to skip saves that change nothing.
    let saved: readonly Comment[] | null = null;
    const fail = (error: unknown) => {
      if (!cancelled) setFailure({ key, error: toAppError(error) });
    };
    const comments = () => useCommentsStore.getState().byWorkspace[workspaceId] ?? [];

    const write = () => {
      window.clearTimeout(timer);
      timer = undefined;
      const current = comments();
      if (!ready || current === saved || (saved === null && current.length === 0)) return;
      saved = current;
      saveReview(projectPath, workspaceId, toReviewFile(workspaceId, projectPath, current, createdAt)).then(
        () => {
          if (!cancelled) setFailure((previous) => (previous?.key === key ? null : previous));
        },
        (error: unknown) => {
          saved = null;
          fail(error);
        },
      );
    };

    loadReview(projectPath, workspaceId).then((value) => {
      if (cancelled) return;
      const review = parseReviewFile(value);
      if (review) {
        createdAt = review.createdAt;
        useCommentsStore.getState().mergeSaved(workspaceId, review.comments);
      }
      ready = true;
      // A file that was read is already "saved"; a first run has nothing to write until the first comment.
      saved = review ? comments() : null;
      // Comments added while the file was loading are written.
      if (comments() !== saved) timer = window.setTimeout(write, SAVE_DELAY_MS);
    }, fail);

    const unsubscribe = useCommentsStore.subscribe((state, previous) => {
      if (state.byWorkspace[workspaceId] === previous.byWorkspace[workspaceId]) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(write, SAVE_DELAY_MS);
    });

    return () => {
      unsubscribe();
      // Leaving the workspace (or closing the window soon after) must not lose the last edit.
      if (timer !== undefined) write();
      cancelled = true;
    };
  }, [workspaceId, projectPath, key]);

  return failure !== null && failure.key === key ? failure.error : null;
}
