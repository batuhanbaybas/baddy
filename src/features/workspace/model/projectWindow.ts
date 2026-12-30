/** One project per window: which one this window shows, and putting a chosen project where it belongs. */

import { isDesktopApp } from "@/lib/tauri";
import { openProjectWindow, releaseProjectWindow } from "@/features/workspace/api/windows";
import { recentProjects } from "@/features/workspace/lib/welcome";
import { syncAppState } from "@/features/workspace/model/persistence";
import { useWorkspacesStore } from "@/features/workspace/model/store";

/**
 * Makes `projectId` this window's project and selects where the user left off; with no workspace (or when a new
 * one was asked for) the "New workspace" dialog opens. Returns whether there is a workspace to go straight into.
 */
export function showProject(projectId: string, newWorkspace: boolean): boolean {
  useWorkspacesStore.setState({ windowProjectId: projectId });
  const { projects, workspaces, activeWorkspaceId, selectWorkspace, openNewWorkspace } = useWorkspacesStore.getState();
  const resume = recentProjects(projects, workspaces, activeWorkspaceId).find(
    (entry) => entry.project.id === projectId,
  )?.resumeWorkspaceId;
  // Never leave another project's workspace selected in this window.
  if (resume) selectWorkspace(resume);
  else useWorkspacesStore.setState({ activeWorkspaceId: null });
  if (newWorkspace || !resume) {
    openNewWorkspace(projectId);
    return false;
  }
  return true;
}

/**
 * Opens a project the user chose: here when this window is free or already shows it, otherwise in that project's
 * own window. Resolves to `true` when this window can go straight into it.
 */
export async function openProject(projectId: string, newWorkspace = false): Promise<boolean> {
  if (isDesktopApp()) {
    // The other window reads the saved state, so a project added a moment ago has to be in it.
    await syncAppState();
    const folder = useWorkspacesStore.getState().projects.find((project) => project.id === projectId)?.folder;
    const isHere = await openProjectWindow({ projectId, folderPath: folder?.path ?? null, newWorkspace });
    if (!isHere) {
      useWorkspacesStore.getState().closeDialog();
      return false;
    }
  }
  return showProject(projectId, newWorkspace);
}

/** This window shows no project any more, so the next one chosen opens here. */
export function releaseProject(): void {
  useWorkspacesStore.setState({ windowProjectId: null });
  if (isDesktopApp()) releaseProjectWindow().catch(() => undefined);
}
