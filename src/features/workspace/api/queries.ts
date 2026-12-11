import { queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/lib/tauri";
import { gitStatusOfProject, listBranches } from "@/features/workspace/api/git";
import { listProjectChanges, listProjectDirectory } from "@/features/workspace/api/projects";

/** How often the changed-files list is re-read while the window is visible: the agent may be changing files. */
export const CHANGES_POLL_MS = 4000;

/** What differs from the project's last commit. Polled, and re-read when the window regains focus. */
export function projectChangesQueryOptions(projectPath: string) {
  return queryOptions({
    queryKey: queryKeys.projectChanges(projectPath),
    queryFn: () => listProjectChanges(projectPath),
    // Not while the window is hidden (the default for `refetchIntervalInBackground`).
    refetchInterval: CHANGES_POLL_MS,
  });
}

/** The direct children of one folder of a project (`""` is the root). */
export function directoryQueryOptions(projectPath: string, relativeDir: string) {
  return queryOptions({
    queryKey: queryKeys.directory(projectPath, relativeDir),
    queryFn: () => listProjectDirectory(projectPath, relativeDir),
  });
}

/** The branch and the staged paths. Polled with the changes: staging can also happen in a terminal. */
export function gitStatusQueryOptions(projectPath: string) {
  return queryOptions({
    queryKey: queryKeys.gitStatus(projectPath),
    queryFn: () => gitStatusOfProject(projectPath),
    refetchInterval: CHANGES_POLL_MS,
  });
}

/** The local branches, read when the branch menu opens (`enabled`) and kept fresh while it is open. */
export function gitBranchesQueryOptions(projectPath: string, enabled: boolean) {
  return queryOptions({
    queryKey: queryKeys.gitBranches(projectPath),
    queryFn: () => listBranches(projectPath),
    enabled,
  });
}
