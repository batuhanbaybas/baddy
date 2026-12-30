import { create } from "zustand";
import { isDesktopApp, onAppStateChanged, onNewWorkspaceRequested, toAppError } from "@/lib/tauri";
import { loadAppState, saveAppState } from "@/features/workspace/api/appState";
import { releaseProjectWindow, windowProject } from "@/features/workspace/api/windows";
import { parseAppState, toAppStateFile, type AppState, type AppStateFile } from "@/features/workspace/lib/appState";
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

function currentState(): AppStateFile {
  const { projects, workspaces, activeWorkspaceId } = useWorkspacesStore.getState();
  const openFiles: Record<string, string[]> = {};
  for (const [workspaceId, paths] of Object.entries(useOpenFilesStore.getState().byWorkspace)) {
    openFiles[workspaceId] = [...paths];
  }
  const reviewed: Record<string, Record<string, string>> = {};
  for (const [workspaceId, marks] of Object.entries(useReviewedStore.getState().byWorkspace)) {
    reviewed[workspaceId] = { ...marks };
  }
  return toAppStateFile({ projects, workspaces, activeWorkspaceId, openFiles, reviewed });
}

/** What the saved file is known to hold of this window's state; only changes from it are written. */
let synced: AppStateFile = toAppStateFile({
  projects: [],
  workspaces: [],
  activeWorkspaceId: null,
  openFiles: {},
  reviewed: {},
});
/** Set while the stores take over what other windows saved, which is not a change to save. */
let isAdopting = false;
let isLoaded = false;
let queue: Promise<void> = Promise.resolve();
let timer: number | undefined;

function adopt(state: AppState) {
  isAdopting = true;
  // Each window stays on its own workspace, whatever another one selected last.
  const own = useWorkspacesStore.getState().activeWorkspaceId;
  const stillExists = state.workspaces.some((workspace) => workspace.id === own);
  const project = useWorkspacesStore.getState().windowProjectId;
  if (project !== null && !state.projects.some((candidate) => candidate.id === project)) {
    useWorkspacesStore.setState({ windowProjectId: null });
    releaseProjectWindow().catch(() => undefined);
  }
  useWorkspacesStore.setState({
    projects: state.projects,
    workspaces: state.workspaces,
    activeWorkspaceId: stillExists ? own : null,
  });
  useOpenFilesStore.setState({ byWorkspace: state.openFiles });
  useReviewedStore.setState({ byWorkspace: state.reviewed });
  isAdopting = false;
}

async function syncOnce() {
  const sent = currentState();
  try {
    const merged = parseAppState(await saveAppState(synced, sent));
    if (merged && JSON.stringify(currentState()) === JSON.stringify(sent)) {
      if (JSON.stringify(toAppStateFile(merged)) !== JSON.stringify(sent)) adopt(merged);
      synced = currentState();
    } else {
      // Changed while saving: what was sent is on disk, the rest goes with the next save.
      synced = sent;
      schedule();
    }
    useStatusStore.setState({ error: null });
  } catch (error: unknown) {
    useStatusStore.setState({ error: toAppError(error) });
  }
}

/** Writes this window's changes now and takes over what other windows saved. Does nothing before loading. */
export function syncAppState(): Promise<void> {
  if (!isLoaded) return Promise.resolve();
  window.clearTimeout(timer);
  queue = queue.then(syncOnce);
  return queue;
}

function schedule() {
  if (isAdopting) return;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void syncAppState(), SAVE_DELAY_MS);
}

function keepSaving() {
  // Dialog and window state change too, but are not saved: only the parts below are compared.
  const stops = [
    useWorkspacesStore.subscribe((state, previous) => {
      if (
        state.projects !== previous.projects ||
        state.workspaces !== previous.workspaces ||
        state.activeWorkspaceId !== previous.activeWorkspaceId
      ) {
        schedule();
      }
    }),
    useOpenFilesStore.subscribe(schedule),
    useReviewedStore.subscribe(schedule),
    onAppStateChanged(() => void syncAppState()),
    onNewWorkspaceRequested(() => {
      const { windowProjectId, openNewWorkspace } = useWorkspacesStore.getState();
      if (windowProjectId !== null) openNewWorkspace(windowProjectId);
    }),
  ];
  // Hot reload replaces this module while the old subscriptions would keep saving: two writers at once.
  import.meta.hot?.dispose(() => {
    for (const stop of stops) stop();
    window.clearTimeout(timer);
  });
}

let restoring: Promise<void> | null = null;

async function restore(): Promise<void> {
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
      synced = currentState();
    }
  } catch (error: unknown) {
    useStatusStore.setState({ error: toAppError(error) });
    return;
  }
  isLoaded = true;
  keepSaving();
}

/**
 * Restores the saved projects, workspaces and open tabs, then keeps saving them whenever they change.
 * Safe to call on every navigation: it only runs once. Nothing is saved when loading failed (e.g. the
 * file is from a newer baddy), so the saved state is never overwritten by an empty one. Resolves to the
 * project this window was opened for, if any.
 */
export async function restoreAppState(): Promise<{ projectId: string; newWorkspace: boolean } | null> {
  if (!isDesktopApp()) return null;
  const isFirst = restoring === null;
  restoring ??= restore();
  await restoring;
  return isFirst ? await windowProject().catch(() => null) : null;
}
