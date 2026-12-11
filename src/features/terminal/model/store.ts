import { create } from "zustand";
import { DEFAULT_TERMINAL_HEIGHT } from "@/features/terminal/lib/height";

type TerminalState = {
  /** Whether the panel is shown. */
  visible: boolean;
  height: number;
  /** Workspaces whose shell was started; their terminals stay alive (hidden) while the user works elsewhere. */
  started: string[];
  /** Workspaces whose shell has ended (the user typed `exit`). */
  ended: string[];
  /** Bumped to start a workspace's shell again. */
  restarts: Record<string, number>;
  toggle: (workspaceId: string) => void;
  hide: () => void;
  setHeight: (height: number) => void;
  setEnded: (workspaceId: string, ended: boolean) => void;
  restart: (workspaceId: string) => void;
  forget: (workspaceId: string) => void;
};

function without(list: string[], id: string): string[] {
  return list.filter((candidate) => candidate !== id);
}

export const useTerminalStore = create<TerminalState>()((set) => ({
  visible: false,
  height: DEFAULT_TERMINAL_HEIGHT,
  started: [],
  ended: [],
  restarts: {},
  toggle: (workspaceId) => {
    set((state) =>
      state.visible
        ? { visible: false }
        : {
            visible: true,
            started: state.started.includes(workspaceId) ? state.started : [...state.started, workspaceId],
          },
    );
  },
  hide: () => {
    set({ visible: false });
  },
  setHeight: (height) => {
    set({ height });
  },
  setEnded: (workspaceId, isEnded) => {
    set((state) => ({
      ended: isEnded ? [...without(state.ended, workspaceId), workspaceId] : without(state.ended, workspaceId),
    }));
  },
  restart: (workspaceId) => {
    set((state) => ({
      ended: without(state.ended, workspaceId),
      restarts: { ...state.restarts, [workspaceId]: (state.restarts[workspaceId] ?? 0) + 1 },
    }));
  },
  forget: (workspaceId) => {
    set((state) => ({ started: without(state.started, workspaceId), ended: without(state.ended, workspaceId) }));
  },
}));

/** Shows or hides the terminal for the workspace (the keyboard shortcut and the title bar button). */
export function useToggleTerminal(workspaceId: string | null): () => void {
  const toggle = useTerminalStore((state) => state.toggle);
  return () => {
    if (workspaceId !== null) toggle(workspaceId);
  };
}

export function useTerminalVisible(): boolean {
  return useTerminalStore((state) => state.visible);
}
