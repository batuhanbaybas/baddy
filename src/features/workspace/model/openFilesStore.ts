import { useEffect } from "react";
import { create } from "zustand";
import { moveOpenFiles, removeOpenFiles } from "@/features/workspace/lib/entries";
import { closeFile, openFile } from "@/features/workspace/lib/openFiles";

type OpenFilesState = {
  /** Open file tabs per workspace id, in tab order. In memory only, like workspaces. */
  byWorkspace: Readonly<Record<string, readonly string[]>>;
  open: (workspaceId: string, path: string) => void;
  close: (workspaceId: string, path: string) => void;
  /** An entry (or a folder with open files in it) was moved on disk: keep its tabs. */
  move: (workspaceId: string, from: string, to: string) => void;
  /** A file or folder was deleted: close its tabs. */
  remove: (workspaceId: string, path: string) => void;
};

const NO_FILES: readonly string[] = [];

export const useOpenFilesStore = create<OpenFilesState>()((set) => ({
  byWorkspace: {},
  open: (workspaceId, path) => {
    set((state) => {
      const current = state.byWorkspace[workspaceId] ?? NO_FILES;
      const next = openFile(current, path);
      return next === current ? state : { byWorkspace: { ...state.byWorkspace, [workspaceId]: next } };
    });
  },
  close: (workspaceId, path) => {
    set((state) => {
      const current = state.byWorkspace[workspaceId] ?? NO_FILES;
      const { paths } = closeFile(current, path);
      return paths === current ? state : { byWorkspace: { ...state.byWorkspace, [workspaceId]: paths } };
    });
  },
  move: (workspaceId, from, to) => {
    set((state) => {
      const current = state.byWorkspace[workspaceId] ?? NO_FILES;
      const next = moveOpenFiles(current, from, to);
      return next === current ? state : { byWorkspace: { ...state.byWorkspace, [workspaceId]: next } };
    });
  },
  remove: (workspaceId, path) => {
    set((state) => {
      const current = state.byWorkspace[workspaceId] ?? NO_FILES;
      const next = removeOpenFiles(current, path);
      return next === current ? state : { byWorkspace: { ...state.byWorkspace, [workspaceId]: next } };
    });
  },
}));

/**
 * The files open as tabs in a workspace. The file shown by the route (`currentPath`) is always one of
 * them: opening it from anywhere (file tree, changes list) adds a tab.
 */
export function useOpenFiles(workspaceId: string | null, currentPath: string | null): readonly string[] {
  const paths = useOpenFilesStore((state) => (workspaceId === null ? undefined : state.byWorkspace[workspaceId]));
  const open = useOpenFilesStore((state) => state.open);
  useEffect(() => {
    if (workspaceId !== null && currentPath !== null) open(workspaceId, currentPath);
  }, [workspaceId, currentPath, open]);
  return paths ?? NO_FILES;
}

export function useCloseFile(): (workspaceId: string, path: string) => void {
  return useOpenFilesStore((state) => state.close);
}

export function useMoveOpenFiles(): (workspaceId: string, from: string, to: string) => void {
  return useOpenFilesStore((state) => state.move);
}

export function useRemoveOpenFiles(): (workspaceId: string, path: string) => void {
  return useOpenFilesStore((state) => state.remove);
}
