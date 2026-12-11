import { useEffect } from "react";
import { create } from "zustand";
import {
  attentionMarker,
  closedDrawer,
  syncDrawer,
  toggleDrawer,
  toggleExpanded,
  type DrawerState,
} from "@/features/agent/lib/drawer";
import { useConversation, useWorkspaceChats } from "@/features/agent/model/chats";

type DrawerStore = {
  /** Whether each workspace's conversation drawer is open; kept while the app runs. */
  byWorkspace: Record<string, DrawerState>;
  toggle: (workspaceId: string) => void;
  toggleExpanded: (workspaceId: string) => void;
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
  toggleExpanded: (workspaceId) => {
    set((state) => change(state, workspaceId, toggleExpanded));
  },
  sync: (workspaceId, marker) => {
    set((state) => change(state, workspaceId, (drawer) => syncDrawer(drawer, marker)));
  },
}));

/** Whether the workspace's conversation drawer is open; it opens itself when the agent needs the user. */
export function useConversationDrawer(workspaceId: string | null): {
  isOpen: boolean;
  isExpanded: boolean;
  toggle: () => void;
  toggleExpanded: () => void;
} {
  const conversation = useConversation(workspaceId);
  const marker = attentionMarker(conversation);
  const isOpen = useDrawerStore((state) =>
    workspaceId === null ? false : (state.byWorkspace[workspaceId]?.open ?? false),
  );
  const isExpanded = useDrawerStore((state) =>
    workspaceId === null ? false : (state.byWorkspace[workspaceId]?.expanded ?? false),
  );
  const toggleIn = useDrawerStore((state) => state.toggle);
  const expandIn = useDrawerStore((state) => state.toggleExpanded);
  const syncIn = useDrawerStore((state) => state.sync);
  // The drawer is a store the conversation drives, so it is brought up to date after a change, not during render.
  useEffect(() => {
    if (workspaceId !== null) syncIn(workspaceId, marker);
  }, [workspaceId, marker, syncIn]);
  return {
    isOpen,
    isExpanded,
    toggle: () => {
      if (workspaceId !== null) toggleIn(workspaceId);
    },
    toggleExpanded: () => {
      if (workspaceId !== null) expandIn(workspaceId);
    },
  };
}

/** Whether the workspace's conversation fills the whole center pane (the layout hides the file meanwhile). */
export function useConversationExpanded(workspaceId: string | null): boolean {
  const expanded = useDrawerStore((state) =>
    workspaceId === null ? false : (state.byWorkspace[workspaceId]?.expanded ?? false),
  );
  // The drawer shows nothing for an empty chat with no other chat to go to, so it cannot fill the pane then.
  const entryCount = useConversation(workspaceId).entries.length;
  const chatCount = useWorkspaceChats(workspaceId).chats.length;
  const hasContent = entryCount > 0 || chatCount > 1;
  return expanded && hasContent;
}

/** Opens or closes the conversation drawer (the keyboard shortcut). */
export function useToggleConversationDrawer(workspaceId: string | null): () => void {
  const toggleIn = useDrawerStore((state) => state.toggle);
  return () => {
    if (workspaceId !== null) toggleIn(workspaceId);
  };
}
