import { useEffect } from "react";
import { create } from "zustand";
import { attentionMarker, closedDrawer, syncDrawer, toggleDrawer, type DrawerState } from "@/features/agent/lib/drawer";
import { useConversation } from "@/features/agent/model/conversations";

type DrawerStore = {
  /** Whether each workspace's conversation drawer is open; kept while the app runs. */
  byWorkspace: Record<string, DrawerState>;
  toggle: (workspaceId: string) => void;
  sync: (workspaceId: string, marker: number) => void;
};

function change(state: DrawerStore, workspaceId: string, next: (drawer: DrawerState) => DrawerState) {
  const current = state.byWorkspace[workspaceId] ?? closedDrawer;
  const updated = next(current);
  return updated === current ? state : { byWorkspace: { ...state.byWorkspace, [workspaceId]: updated } };
}

const useDrawerStore = create<DrawerStore>()((set) => ({
  byWorkspace: {},
  toggle: (workspaceId) => {
    set((state) => change(state, workspaceId, toggleDrawer));
  },
  sync: (workspaceId, marker) => {
    set((state) => change(state, workspaceId, (drawer) => syncDrawer(drawer, marker)));
  },
}));

/** Whether the workspace's conversation drawer is open; it opens itself when the agent needs the user. */
export function useConversationDrawer(workspaceId: string | null): { isOpen: boolean; toggle: () => void } {
  const conversation = useConversation(workspaceId);
  const marker = attentionMarker(conversation);
  const isOpen = useDrawerStore((state) =>
    workspaceId === null ? false : (state.byWorkspace[workspaceId]?.open ?? false),
  );
  const toggleIn = useDrawerStore((state) => state.toggle);
  const syncIn = useDrawerStore((state) => state.sync);
  // The drawer is a store the conversation drives, so it is brought up to date after a change, not during render.
  useEffect(() => {
    if (workspaceId !== null) syncIn(workspaceId, marker);
  }, [workspaceId, marker, syncIn]);
  return {
    isOpen,
    toggle: () => {
      if (workspaceId !== null) toggleIn(workspaceId);
    },
  };
}

/** Opens or closes the conversation drawer (the keyboard shortcut). */
export function useToggleConversationDrawer(workspaceId: string | null): () => void {
  const toggleIn = useDrawerStore((state) => state.toggle);
  return () => {
    if (workspaceId !== null) toggleIn(workspaceId);
  };
}
