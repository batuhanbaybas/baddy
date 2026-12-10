import { create } from "zustand";
import { markReviewed, moveMarks, unmarkReviewed, type ReviewMarks } from "@/features/workspace/lib/reviewed";
import type { FileChange } from "@/shared/types";

type ReviewedState = {
  /** The files marked as reviewed, per workspace id. Saved with the app state (`persistence.ts`). */
  byWorkspace: Readonly<Record<string, ReviewMarks>>;
  mark: (workspaceId: string, files: readonly FileChange[]) => void;
  unmark: (workspaceId: string, paths: readonly string[]) => void;
  /** A file or folder was renamed or moved: its marks follow it. */
  move: (workspaceId: string, from: string, to: string) => void;
};

const NO_MARKS: ReviewMarks = {};

function update(
  state: ReviewedState,
  workspaceId: string,
  change: (marks: ReviewMarks) => ReviewMarks,
): Pick<ReviewedState, "byWorkspace"> | ReviewedState {
  const current = state.byWorkspace[workspaceId] ?? NO_MARKS;
  const next = change(current);
  return next === current ? state : { byWorkspace: { ...state.byWorkspace, [workspaceId]: next } };
}

export const useReviewedStore = create<ReviewedState>()((set) => ({
  byWorkspace: {},
  mark: (workspaceId, files) => {
    set((state) => update(state, workspaceId, (marks) => markReviewed(marks, files)));
  },
  unmark: (workspaceId, paths) => {
    set((state) => update(state, workspaceId, (marks) => unmarkReviewed(marks, paths)));
  },
  move: (workspaceId, from, to) => {
    set((state) => update(state, workspaceId, (marks) => moveMarks(marks, from, to)));
  },
}));

/** The workspace's reviewed marks (a stable empty object when there are none). */
export function useReviewMarks(workspaceId: string | null): ReviewMarks {
  return useReviewedStore((state) => (workspaceId === null ? undefined : state.byWorkspace[workspaceId])) ?? NO_MARKS;
}

export function useReviewActions() {
  const mark = useReviewedStore((state) => state.mark);
  const unmark = useReviewedStore((state) => state.unmark);
  return { mark, unmark };
}

export function useMoveReviewMarks(): (workspaceId: string, from: string, to: string) => void {
  return useReviewedStore((state) => state.move);
}
