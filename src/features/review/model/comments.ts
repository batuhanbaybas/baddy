import { create } from "zustand";
import type { Anchor, Comment } from "@/shared/types";

type CommentsState = {
  /** Comments per workspace (a workspace is one review of one task). */
  byWorkspace: Readonly<Record<string, readonly Comment[]>>;
  addComment: (workspaceId: string, comment: Comment) => void;
  removeComment: (workspaceId: string, commentId: string) => void;
  /** Re-anchors comments after their file was saved (their lines may have moved or changed). */
  updateAnchors: (workspaceId: string, anchors: ReadonlyMap<string, Anchor>) => void;
};

const noComments: readonly Comment[] = [];

/**
 * In memory for now, like workspaces: comments reset on restart. Writing them to
 * `.baddy/reviews/` (see review-domain.md) comes with the persistence decision.
 */
const useCommentsStore = create<CommentsState>()((set) => ({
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
