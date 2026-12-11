import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/tauri";
import { createBranch, deleteBranch, switchBranch } from "@/features/workspace/api/git";
import { toast } from "@/shared/ui";

/**
 * Creating, switching and deleting local branches. Each is an explicit user action; git refuses anything that
 * would lose work (its reason is the toast). A switch changes the files on disk, so everything read from the
 * project is read again.
 */
export function useBranchActions(projectPath: string, onSwitched: () => void) {
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all(
      [
        queryKeys.gitStatus(projectPath),
        queryKeys.gitBranches(projectPath),
        queryKeys.projectChanges(projectPath),
        queryKeys.directories(projectPath),
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
  const onError = (error: Error) => {
    toast.error(error.message);
  };

  const create = useMutation({
    mutationFn: (name: string) => createBranch(projectPath, name),
    onSuccess: refresh,
    onError,
  });
  const switchTo = useMutation({
    mutationFn: (name: string) => switchBranch(projectPath, name),
    onSuccess: async () => {
      await refresh();
      onSwitched();
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: (name: string) => deleteBranch(projectPath, name),
    onSuccess: async (_, name) => {
      await refresh();
      toast.info(`Deleted branch ${name}.`);
    },
    onError,
  });

  return {
    /** Resolves `true` when the branch was created, so the dialog can close. */
    create: (name: string) =>
      create.mutateAsync(name).then(
        () => true,
        () => false,
      ),
    switchTo: (name: string) => {
      switchTo.mutate(name);
    },
    remove: (name: string) =>
      remove.mutateAsync(name).then(
        () => true,
        () => false,
      ),
    isBusy: create.isPending || switchTo.isPending || remove.isPending,
  };
}
