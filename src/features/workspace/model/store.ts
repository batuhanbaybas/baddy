import { create } from "zustand";
import { forgetProject } from "@/features/workspace/api/projects";
import { releaseProjectWindow } from "@/features/workspace/api/windows";
import { isDesktopApp } from "@/lib/tauri";
import type { LocalProject } from "@/shared/types";
import {
  copyWorkspaceName,
  normalizeName,
  removeWorkspaces,
  renameWorkspaceIn,
  resolveNewWorkspaceProjectId,
  type Project,
  type ProjectSource,
  type Workspace,
} from "@/features/workspace/model/workspaces";

/** Which workspace dialog is open (kept here so a keyboard shortcut can open it from anywhere). */
export type WorkspaceDialog =
  | { kind: "addProject"; source: ProjectSource | null }
  | { kind: "newWorkspace"; projectId: string }
  | { kind: "renameWorkspace"; workspaceId: string }
  | { kind: "deleteWorkspace"; workspaceId: string }
  | { kind: "removeProject"; projectId: string }
  | null;

type WorkspacesState = {
  projects: Project[];
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
  /** The one project this window shows (`null`: none chosen yet). Not saved. */
  windowProjectId: string | null;
  dialog: WorkspaceDialog;
  /** Adds a project and returns its id. */
  addProject: (name: string, source: ProjectSource, folder: LocalProject | null) => string;
  addWorkspace: (projectId: string, name: string) => void;
  /** Adds a new workspace named like `<name> copy` in the same project and selects it. */
  duplicateWorkspace: (workspaceId: string) => void;
  selectWorkspace: (id: string) => void;
  /** Opens "Add project"; with a source the dialog offers only that way of adding (open or clone). */
  openAddProject: (source?: ProjectSource) => void;
  /** Opens "New workspace" for a project; without one, for the current project (or "Add project" if none). */
  openNewWorkspace: (projectId?: string) => void;
  /** Opens the dialog that renames a workspace. */
  openRenameWorkspace: (workspaceId: string) => void;
  /** Renames a workspace; validate with `validateName` first. */
  renameWorkspace: (workspaceId: string, name: string) => void;
  /** Asks for confirmation before `deleteWorkspace` / `removeProject`. */
  confirmDeleteWorkspace: (workspaceId: string) => void;
  confirmRemoveProject: (projectId: string) => void;
  /** Removes the workspace from the list; files on disk are not touched. */
  deleteWorkspace: (workspaceId: string) => void;
  /** Removes the project and its workspaces from the list; files on disk are not touched. */
  removeProject: (projectId: string) => void;
  closeDialog: () => void;
};

/**
 * Projects and workspaces live here while the app runs; `restoreAppState` (model/persistence.ts) loads them
 * at startup and saves every change to the app data folder.
 * Validate names with `validateName` before adding.
 */
export const useWorkspacesStore = create<WorkspacesState>()((set, get) => ({
  projects: [],
  workspaces: [],
  activeWorkspaceId: null,
  windowProjectId: null,
  dialog: null,
  addProject: (name, source, folder) => {
    const project: Project = {
      id: crypto.randomUUID(),
      name: normalizeName(name),
      source,
      folder,
    };
    set((state) => ({ projects: [...state.projects, project] }));
    return project.id;
  },
  addWorkspace: (projectId, name) => {
    const workspace: Workspace = {
      id: crypto.randomUUID(),
      projectId,
      name: normalizeName(name),
    };
    set((state) => ({
      workspaces: [...state.workspaces, workspace],
      activeWorkspaceId: workspace.id,
    }));
  },
  duplicateWorkspace: (workspaceId) => {
    const original = get().workspaces.find((workspace) => workspace.id === workspaceId);
    if (!original) return;
    const names = get()
      .workspaces.filter((workspace) => workspace.projectId === original.projectId)
      .map((workspace) => workspace.name);
    get().addWorkspace(original.projectId, copyWorkspaceName(original.name, names));
  },
  selectWorkspace: (id) => {
    set({ activeWorkspaceId: id });
  },
  openAddProject: (source) => {
    set({ dialog: { kind: "addProject", source: source ?? null } });
  },
  openNewWorkspace: (projectId) => {
    const { projects, workspaces, activeWorkspaceId } = get();
    const target = projectId ?? resolveNewWorkspaceProjectId(projects, workspaces, activeWorkspaceId);
    set({
      dialog: target === null ? { kind: "addProject", source: null } : { kind: "newWorkspace", projectId: target },
    });
  },
  openRenameWorkspace: (workspaceId) => {
    set({ dialog: { kind: "renameWorkspace", workspaceId } });
  },
  renameWorkspace: (workspaceId, name) => {
    set((state) => ({
      workspaces: renameWorkspaceIn(state.workspaces, workspaceId, name),
    }));
  },
  confirmDeleteWorkspace: (workspaceId) => {
    set({ dialog: { kind: "deleteWorkspace", workspaceId } });
  },
  confirmRemoveProject: (projectId) => {
    set({ dialog: { kind: "removeProject", projectId } });
  },
  deleteWorkspace: (workspaceId) => {
    set((state) => removeWorkspaces(state.workspaces, state.activeWorkspaceId, ({ id }) => id === workspaceId));
  },
  removeProject: (projectId) => {
    const folder = get().projects.find((project) => project.id === projectId)?.folder;
    // Revoke Rust's read access to the folder; failing to do so only leaves it readable until restart.
    if (folder && isDesktopApp()) forgetProject(folder.path).catch(() => undefined);
    if (get().windowProjectId === projectId && isDesktopApp()) releaseProjectWindow().catch(() => undefined);
    set((state) => ({
      projects: state.projects.filter((project) => project.id !== projectId),
      windowProjectId: state.windowProjectId === projectId ? null : state.windowProjectId,
      ...removeWorkspaces(state.workspaces, state.activeWorkspaceId, (workspace) => workspace.projectId === projectId),
    }));
  },
  closeDialog: () => {
    set({ dialog: null });
  },
}));

export function useProjects(): Project[] {
  return useWorkspacesStore((state) => state.projects);
}

export function useWorkspaces(): Workspace[] {
  return useWorkspacesStore((state) => state.workspaces);
}

export function useActiveWorkspaceId(): string | null {
  return useWorkspacesStore((state) => state.activeWorkspaceId);
}

export function useWorkspaceDialog(): WorkspaceDialog {
  return useWorkspacesStore((state) => state.dialog);
}

export function useWorkspaceActions() {
  const addProject = useWorkspacesStore((state) => state.addProject);
  const addWorkspace = useWorkspacesStore((state) => state.addWorkspace);
  const duplicateWorkspace = useWorkspacesStore((state) => state.duplicateWorkspace);
  const selectWorkspace = useWorkspacesStore((state) => state.selectWorkspace);
  const openAddProject = useWorkspacesStore((state) => state.openAddProject);
  const openNewWorkspace = useWorkspacesStore((state) => state.openNewWorkspace);
  const openRenameWorkspace = useWorkspacesStore((state) => state.openRenameWorkspace);
  const renameWorkspace = useWorkspacesStore((state) => state.renameWorkspace);
  const confirmDeleteWorkspace = useWorkspacesStore((state) => state.confirmDeleteWorkspace);
  const confirmRemoveProject = useWorkspacesStore((state) => state.confirmRemoveProject);
  const deleteWorkspace = useWorkspacesStore((state) => state.deleteWorkspace);
  const removeProject = useWorkspacesStore((state) => state.removeProject);
  const closeDialog = useWorkspacesStore((state) => state.closeDialog);
  return {
    addProject,
    addWorkspace,
    duplicateWorkspace,
    selectWorkspace,
    openAddProject,
    openNewWorkspace,
    openRenameWorkspace,
    renameWorkspace,
    confirmDeleteWorkspace,
    confirmRemoveProject,
    deleteWorkspace,
    removeProject,
    closeDialog,
  };
}

/** The project of the active workspace, or `null` when no workspace is selected. */
export function useActiveProject(): Project | null {
  return useWorkspacesStore((state) => {
    const workspace = state.workspaces.find((candidate) => candidate.id === state.activeWorkspaceId);
    return state.projects.find((project) => project.id === workspace?.projectId) ?? null;
  });
}

/** The project of a workspace, or `null` when the workspace does not exist (e.g. it was deleted). */
export function useWorkspaceProject(workspaceId: string): Project | null {
  return useWorkspacesStore((state) => {
    const workspace = state.workspaces.find((candidate) => candidate.id === workspaceId);
    return state.projects.find((project) => project.id === workspace?.projectId) ?? null;
  });
}

/** Every workspace that has a folder on disk, with that folder (for things that run in it, like the terminal). */
export function useWorkspaceFolders(): { id: string; path: string }[] {
  const workspaces = useWorkspacesStore((state) => state.workspaces);
  const projects = useWorkspacesStore((state) => state.projects);
  return workspaces.flatMap((workspace) => {
    const path = projects.find((project) => project.id === workspace.projectId)?.folder?.path;
    return path === undefined ? [] : [{ id: workspace.id, path }];
  });
}

/** The projects that have a folder on this computer, by name. */
export function useProjectFolders(): { name: string; path: string }[] {
  const projects = useWorkspacesStore((state) => state.projects);
  return projects.flatMap((project) => (project.folder ? [{ name: project.name, path: project.folder.path }] : []));
}

export function useWindowProjectId(): string | null {
  return useWorkspacesStore((state) => state.windowProjectId);
}

/** The projects the sidebar shows: this window's own (all of them in a plain browser, which has no windows). */
export function useVisibleProjects(): Project[] {
  const projects = useProjects();
  const own = useWindowProjectId();
  return own === null ? projects : projects.filter((project) => project.id === own);
}
