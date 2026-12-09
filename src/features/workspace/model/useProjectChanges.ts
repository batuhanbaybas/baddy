import { useQuery } from "@tanstack/react-query";
import { projectChangesQueryOptions } from "@/features/workspace/api/queries";
import type { ProjectChanges } from "@/shared/types";

export type ProjectChangesState =
  { status: "loading" } | { status: "loaded"; changes: ProjectChanges } | { status: "error"; message: string };

/**
 * The project's changes since its last commit, re-read every few seconds while the window is visible
 * and whenever it regains focus (see `projectChangesQueryOptions`). Data that was already read stays
 * on screen while a re-read fails or runs.
 */
export function useProjectChanges(projectPath: string) {
  const query = useQuery(projectChangesQueryOptions(projectPath));
  const state: ProjectChangesState = query.data
    ? { status: "loaded", changes: query.data }
    : query.isError
      ? { status: "error", message: query.error.message }
      : { status: "loading" };
  return {
    state,
    refresh: () => {
      void query.refetch();
    },
  };
}
