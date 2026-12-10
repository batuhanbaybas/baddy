import { create } from "zustand";
import { isDesktopApp, toAppError } from "@/lib/tauri";
import { loadAppState, saveAppState } from "@/features/workspace/api/appState";
import { parseAppState, toAppStateFile, type AppState } from "@/features/workspace/lib/appState";
import { useOpenFilesStore } from "@/features/workspace/model/openFilesStore";
import { useReviewedStore } from "@/features/workspace/model/reviewedStore";
import { useWorkspacesStore } from "@/features/workspace/model/store";
import type { AppError } from "@/shared/types";

/** How long after the last change the state is written (changes come in bursts, e.g. opening a project). */
const SAVE_DELAY_MS = 400;

const useStatusStore = create<{ error: AppError | null }>()(() => ({ error: null }));

/** The last failure to load or save the app state, or `null`. Until it clears, changes may be lost on restart. */
export function usePersistenceError(): AppError | null {
  return useStatusStore((state) => state.error);
}

function currentState(): AppState {
  const { projects, workspaces, activeWorkspaceId } = useWorkspacesStore.getState();
  const openFiles: Record<string, string[]> = {};
  for (const [workspaceId, paths] of Object.entries(useOpenFilesStore.getState().byWorkspace)) {
    openFiles[workspaceId] = [...paths];
  }
  const reviewed: Record<string, Record<string, string>> = {};
  for (const [workspaceId, marks] of Object.entries(useReviewedStore.getState().byWorkspace)) {
    reviewed[workspaceId] = { ...marks };
  }
  return { projects, workspaces, activeWorkspaceId, openFiles, reviewed };
}

function save() {
  saveAppState(toAppStateFile(currentState())).then(
    () => {
      useStatusStore.setState({ error: null });
    },
    (error: unknown) => {
      useStatusStore.setState({ error: toAppError(error) });
    },
  );
}

let started = false;

/**
 * Restores the saved projects, workspaces and open tabs, then keeps saving them whenever they change.
 * Safe to call on every navigation: it only runs once. Nothing is saved when loading failed (e.g. the
 * file is from a newer baddy), so the saved state is never overwritten by an empty one.
 */
export async function restoreAppState(): Promise<void> {
  if (started || !isDesktopApp()) return;
  started = true;
  try {
    const saved = parseAppState(await loadAppState());
    if (saved) {
      useWorkspacesStore.setState({
        projects: saved.projects,
        workspaces: saved.workspaces,
        activeWorkspaceId: saved.activeWorkspaceId,
      });
      useOpenFilesStore.setState({ byWorkspace: saved.openFiles });
      useReviewedStore.setState({ byWorkspace: saved.reviewed });
    }
  } catch (error: unknown) {
    useStatusStore.setState({ error: toAppError(error) });
    return;
  }

  let timer: number | undefined;
  const schedule = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(save, SAVE_DELAY_MS);
  };
  // Dialog state changes too, but it is not saved: only the parts below are compared.
  const stopWorkspaces = useWorkspacesStore.subscribe((state, previous) => {
    if (
      state.projects !== previous.projects ||
      state.workspaces !== previous.workspaces ||
      state.activeWorkspaceId !== previous.activeWorkspaceId
    ) {
      schedule();
    }
  });
  const stopOpenFiles = useOpenFilesStore.subscribe(schedule);
  const stopReviewed = useReviewedStore.subscribe(schedule);
  // Hot reload replaces this module while the old subscriptions would keep saving: two writers at once.
  import.meta.hot?.dispose(() => {
    stopWorkspaces();
    stopOpenFiles();
    stopReviewed();
    window.clearTimeout(timer);
  });
}
