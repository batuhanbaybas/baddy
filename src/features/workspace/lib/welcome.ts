import type { Project, Workspace } from "@/features/workspace/model/workspaces";

export type RecentProject = {
  project: Project;
  workspaceCount: number;
  /** The workspace to open when the project is chosen, or `null` when the project has none yet. */
  resumeWorkspaceId: string | null;
};

/**
 * The projects for the welcome screen: the one the user was last working in first, then the others, newest added
 * first. Choosing a project resumes its active workspace, or its first one.
 */
export function recentProjects(
  projects: readonly Project[],
  workspaces: readonly Workspace[],
  activeWorkspaceId: string | null,
): RecentProject[] {
  const activeProjectId = workspaces.find((workspace) => workspace.id === activeWorkspaceId)?.projectId;
  const entries = [...projects].reverse().map((project): RecentProject => {
    const own = workspaces.filter((workspace) => workspace.projectId === project.id);
    const active = own.find((workspace) => workspace.id === activeWorkspaceId);
    return { project, workspaceCount: own.length, resumeWorkspaceId: (active ?? own[0])?.id ?? null };
  });
  return [
    ...entries.filter((entry) => entry.project.id === activeProjectId),
    ...entries.filter((entry) => entry.project.id !== activeProjectId),
  ];
}

/** "3 workspaces", "1 workspace" or "No workspaces yet". */
export function workspaceCountLabel(count: number): string {
  if (count === 0) return "No workspaces yet";
  return count === 1 ? "1 workspace" : `${String(count)} workspaces`;
}

/** Keeps the projects whose name or folder contains `query` (case-insensitive); an empty query keeps all. */
export function filterRecent(entries: readonly RecentProject[], query: string): RecentProject[] {
  const needle = query.trim().toLocaleLowerCase();
  if (needle === "") return [...entries];
  return entries.filter(({ project }) =>
    [project.name, project.folder?.path ?? ""].some((text) => text.toLocaleLowerCase().includes(needle)),
  );
}
