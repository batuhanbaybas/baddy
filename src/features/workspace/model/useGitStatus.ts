import { useQuery } from "@tanstack/react-query";
import { gitStatusQueryOptions } from "@/features/workspace/api/queries";
import { stagedSet } from "@/features/workspace/lib/git";

const NOTHING_STAGED: ReadonlySet<string> = new Set<string>();

/**
 * The branch, which paths are staged and how the branch stands against its remote, re-read every few seconds with the changes. Until it is read
 * (or when it cannot be) nothing counts as staged and there is no branch: the changes list still works.
 */
export function useGitStatus(projectPath: string) {
  const { data } = useQuery(gitStatusQueryOptions(projectPath));
  return {
    branch: data?.branch ?? null,
    staged: data ? stagedSet(data.staged) : NOTHING_STAGED,
    sync: data?.sync ?? null,
  };
}
