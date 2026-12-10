/**
 * Projects and workspaces as the UI knows them for now: front-end only, kept in memory.
 * A project is one codebase (repository); a workspace is one task inside a project (later: its own
 * git worktree and branch). When Rust stores them, these types move to src/shared/types and mirror Rust.
 */

import type { LocalProject } from "@/shared/types";

/** How the project was added. "local" picks a folder (via Rust); GitHub cloning and quick start come later. */
export const PROJECT_SOURCES = ["local", "github", "quickStart"] as const;
export type ProjectSource = (typeof PROJECT_SOURCES)[number];

export type Project = {
  id: string;
  name: string;
  source: ProjectSource;
  /** The local folder, for "Open project" (picked and inspected by Rust); `null` for the other sources for now. */
  folder: LocalProject | null;
};

export type Workspace = {
  id: string;
  projectId: string;
  name: string;
};

export const NAME_MAX_LENGTH = 64;

/** Trims and collapses inner whitespace: `"  my   app "` → `"my app"`. */
export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

/**
 * Returns a user-facing error for an invalid project/workspace name, or `null` when it can be used.
 * `existingNames` are the names it must not repeat (case- and spacing-insensitive).
 */
export function validateName(
  name: string,
  existingNames: readonly string[],
  kind: "project" | "workspace",
): string | null {
  const normalized = normalizeName(name);
  if (normalized.length === 0) return `Enter a name for the ${kind}.`;
  if (normalized.length > NAME_MAX_LENGTH) return `Use ${String(NAME_MAX_LENGTH)} characters or fewer.`;
  const key = normalized.toLocaleLowerCase();
  if (existingNames.some((existing) => normalizeName(existing).toLocaleLowerCase() === key)) {
    return `A ${kind} with this name already exists.`;
  }
  return null;
}

/**
 * Returns a user-facing error when the project's source is not ready to add, or `null`.
 * "Open project" needs a picked folder that is not already a project.
 */
export function validateProjectFolder(
  source: ProjectSource,
  folder: LocalProject | null,
  projects: readonly Project[],
): string | null {
  if (source !== "local") return null;
  if (!folder) return "Choose the project's folder.";
  if (projects.some((project) => project.folder?.path === folder.path)) return "This folder is already a project.";
  return null;
}

/** City names used for automatic workspace names, e.g. `lisbon`, then `lisbon-v2` once taken. */
export const WORKSPACE_NAME_POOL = [
  "amsterdam",
  "athens",
  "berlin",
  "bogota",
  "cairo",
  "dublin",
  "helsinki",
  "istanbul",
  "izmir",
  "kyoto",
  "lagos",
  "lima",
  "lisbon",
  "madrid",
  "montreal",
  "nairobi",
  "oslo",
  "porto",
  "prague",
  "quito",
  "riga",
  "seoul",
  "sydney",
  "tallinn",
  "tbilisi",
  "tokyo",
  "valencia",
  "vienna",
  "warsaw",
  "zurich",
] as const;

/**
 * Suggests an unused workspace name. Starts at a random city (`random` returns [0, 1)) and takes the
 * first one not used yet; when every city is taken, adds the smallest free version suffix (`-v2`, `-v3`…).
 */
export function suggestWorkspaceName(
  existingNames: readonly string[],
  random: () => number = Math.random,
  pool: readonly string[] = WORKSPACE_NAME_POOL,
): string {
  const taken = new Set(existingNames.map((name) => normalizeName(name).toLocaleLowerCase()));
  const start = Math.floor(random() * pool.length);
  for (let version = 1; ; version++) {
    for (let offset = 0; offset < pool.length; offset++) {
      const city = pool[(start + offset) % pool.length];
      if (city === undefined) continue;
      const candidate = version === 1 ? city : `${city}-v${String(version)}`;
      if (!taken.has(candidate)) return candidate;
    }
    if (pool.length === 0) return `workspace-v${String(version)}`;
  }
}

/**
 * Which project "New workspace" (e.g. the keyboard shortcut) adds to: the active workspace's project,
 * else the first project, else `null` (there is no project yet, so the user has to add one first).
 */
export function resolveNewWorkspaceProjectId(
  projects: readonly Project[],
  workspaces: readonly Workspace[],
  activeWorkspaceId: string | null,
): string | null {
  const active = workspaces.find((workspace) => workspace.id === activeWorkspaceId);
  if (active && projects.some((project) => project.id === active.projectId)) return active.projectId;
  return projects[0]?.id ?? null;
}

export type WorkspaceSelection = {
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
};

/**
 * Removes workspaces matching `isRemoved` (from the list only — nothing on disk changes). When the
 * active workspace goes, the selection moves to a remaining workspace of the same project, else to none.
 */
export function removeWorkspaces(
  workspaces: readonly Workspace[],
  activeWorkspaceId: string | null,
  isRemoved: (workspace: Workspace) => boolean,
): WorkspaceSelection {
  const remaining = workspaces.filter((workspace) => !isRemoved(workspace));
  if (remaining.some((workspace) => workspace.id === activeWorkspaceId)) {
    return { workspaces: remaining, activeWorkspaceId };
  }
  const active = workspaces.find((workspace) => workspace.id === activeWorkspaceId);
  const sibling = active && remaining.find((workspace) => workspace.projectId === active.projectId);
  return { workspaces: remaining, activeWorkspaceId: sibling?.id ?? null };
}

/** The workspaces with one renamed (its name is normalized); the others are left as they are. */
export function renameWorkspaceIn(workspaces: readonly Workspace[], id: string, name: string): Workspace[] {
  return workspaces.map((workspace) => (workspace.id === id ? { ...workspace, name: normalizeName(name) } : workspace));
}

/** A free name for a copy of a workspace: `lisbon copy`, then `lisbon copy 2`… (cut to fit the name limit). */
export function copyWorkspaceName(name: string, existingNames: readonly string[]): string {
  const taken = new Set(existingNames.map((existing) => normalizeName(existing).toLocaleLowerCase()));
  for (let number = 1; ; number++) {
    const suffix = number === 1 ? " copy" : ` copy ${String(number)}`;
    const candidate = `${normalizeName(name)
      .slice(0, NAME_MAX_LENGTH - suffix.length)
      .trimEnd()}${suffix}`;
    if (!taken.has(candidate.toLocaleLowerCase())) return candidate;
  }
}
