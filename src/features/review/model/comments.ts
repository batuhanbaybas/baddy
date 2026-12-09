import { create } from "zustand";
import { mergeLoaded } from "@/features/review/lib/reviewFile";
import type { Anchor, Comment } from "@/shared/types";

type CommentsState = {
  /** Comments per workspace (a workspace is one review of one task). */
  byWorkspace: Readonly<Record<string, readonly Comment[]>>;
  addComment: (workspaceId: string, comment: Comment) => void;
  removeComment: (workspaceId: string, commentId: string) => void;
  /** Re-anchors comments after their file was saved (their lines may have moved or changed). */
  updateAnchors: (workspaceId: string, anchors: ReadonlyMap<string, Anchor>) => void;
  /** Adds the comments read from disk to those already in memory (see `mergeLoaded`). */
  mergeSaved: (workspaceId: string, saved: readonly Comment[]) => void;
};

const noComments: readonly Comment[] = [];

/** Comments live here while the app runs; `useReviewPersistence` loads and saves them (`.baddy/reviews/`). */
export const useCommentsStore = create<CommentsState>()((set) => ({
  byWorkspace: {},
  addComment: (workspaceId, comment) => {
    set((state) => ({
      byWorkspace: { ...state.byWorkspace, [workspaceId]: [...(state.byWorkspace[workspaceId] ?? []), comment] },
    }));
  },
  removeComment: (workspaceId, commentId) => {
    set((state) => ({
      byWorkspace: {
        ...state.byWorkspace,
        [workspaceId]: (state.byWorkspace[workspaceId] ?? []).filter((comment) => comment.id !== commentId),
      },
    }));
  },
  mergeSaved: (workspaceId, saved) => {
    set((state) => ({
      byWorkspace: {
        ...state.byWorkspace,
        [workspaceId]: mergeLoaded(saved, state.byWorkspace[workspaceId] ?? []),
      },
    }));
  },
  updateAnchors: (workspaceId, anchors) => {
    set((state) => ({
      byWorkspace: {
        ...state.byWorkspace,
        [workspaceId]: (state.byWorkspace[workspaceId] ?? []).map((comment) => {
          const anchor = anchors.get(comment.id);
          return anchor ? { ...comment, anchor } : comment;
        }),
      },
    }));
  },
}));

export function useWorkspaceComments(workspaceId: string): readonly Comment[] {
  return useCommentsStore((state) => state.byWorkspace[workspaceId] ?? noComments);
}

export function useCommentActions() {
  const addComment = useCommentsStore((state) => state.addComment);
  const removeComment = useCommentsStore((state) => state.removeComment);
  const updateAnchors = useCommentsStore((state) => state.updateAnchors);
  return { addComment, removeComment, updateAnchors };
}
