/**
 * The app state that survives a restart (projects, workspaces, open file tabs) and its file format.
 * The shape mirrors `AppStateFile` in src-tauri/src/persistence.rs. Data read from disk is `unknown`
 * until `parseAppState` has checked it; anything malformed is dropped rather than trusted.
 */

import { PROJECT_SOURCES, type Project, type Workspace } from "@/features/workspace/model/workspaces";
import type { LocalProject } from "@/shared/types";

export const APP_STATE_VERSION = 1;

export type AppState = {
  projects: Project[];
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
  /** Open file tabs (project-relative paths, in tab order) per workspace id. */
  openFiles: Record<string, string[]>;
  /** Files marked as reviewed per workspace id: path → fingerprint of the change when it was marked. */
  reviewed: Record<string, Record<string, string>>;
};

export type AppStateFile = AppState & { version: typeof APP_STATE_VERSION };

export function toAppStateFile(state: AppState): AppStateFile {
  return { version: APP_STATE_VERSION, ...state };
}

type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString);
}

function parseFolder(value: unknown): LocalProject | null {
  if (!isObject(value)) return null;
  const { path, name, isGitRepo, remoteUrl, branch } = value;
  if (!isString(path) || !isString(name) || typeof isGitRepo !== "boolean") return null;
  if (remoteUrl !== null && !isString(remoteUrl)) return null;
  if (branch !== null && !isString(branch)) return null;
  return { path, name, isGitRepo, remoteUrl, branch };
}

function parseProject(value: unknown): Project | null {
  if (!isObject(value)) return null;
  const { id, name, source, folder } = value;
  if (!isString(id) || !isString(name)) return null;
  const knownSource = PROJECT_SOURCES.find((candidate) => candidate === source);
  if (knownSource === undefined) return null;
  const parsedFolder = folder === null ? null : parseFolder(folder);
  if (folder !== null && parsedFolder === null) return null;
  return { id, name, source: knownSource, folder: parsedFolder };
}

function parseWorkspace(value: unknown): Workspace | null {
  if (!isObject(value)) return null;
  const { id, projectId, name } = value;
  return isString(id) && isString(projectId) && isString(name) ? { id, projectId, name } : null;
}

function parseList<T>(value: unknown, parseItem: (item: unknown) => T | null): T[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: unknown) => {
    const parsed = parseItem(item);
    return parsed === null ? [] : [parsed];
  });
}

/**
 * Checks what was read from `state.json`. Returns `null` for anything that is not a version-1 state;
 * inside one, malformed entries are dropped, and workspaces / tabs / the active workspace that point at
 * something that no longer exists are dropped with them.
 */
export function parseAppState(value: unknown): AppState | null {
  if (!isObject(value) || value.version !== APP_STATE_VERSION) return null;

  const projects = parseList(value.projects, parseProject);
  const projectIds = new Set(projects.map((project) => project.id));
  const workspaces = parseList(value.workspaces, parseWorkspace).filter((workspace) =>
    projectIds.has(workspace.projectId),
  );
  const workspaceIds = new Set(workspaces.map((workspace) => workspace.id));

  const activeId = value.activeWorkspaceId;
  const activeWorkspaceId = isString(activeId) && workspaceIds.has(activeId) ? activeId : null;

  const openFiles: Record<string, string[]> = {};
  const savedTabs = value.openFiles;
  if (isObject(savedTabs)) {
    for (const [workspaceId, paths] of Object.entries(savedTabs)) {
      if (workspaceIds.has(workspaceId) && isStringArray(paths)) openFiles[workspaceId] = paths;
    }
  }
  const reviewed: Record<string, Record<string, string>> = {};
  const savedMarks = value.reviewed;
  if (isObject(savedMarks)) {
    for (const [workspaceId, marks] of Object.entries(savedMarks)) {
      if (!workspaceIds.has(workspaceId) || !isObject(marks)) continue;
      reviewed[workspaceId] = Object.fromEntries(
        Object.entries(marks).filter((entry): entry is [string, string] => isString(entry[1])),
      );
    }
  }
  return { projects, workspaces, activeWorkspaceId, openFiles, reviewed };
}
