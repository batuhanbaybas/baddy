import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/tauri";
import { commitStaged, pushProject, revertFiles, stageFiles, suggestCommitMessage, unstageFiles } from "@/features/workspace/api/git";
import { useRemoveOpenFiles } from "@/features/workspace/model/openFilesStore";
import { useActiveWorkspaceId } from "@/features/workspace/model/store";
import { toast } from "@/shared/ui";

/** A small, quick model is enough to summarize a diff in a line or two. */
const COMMIT_MESSAGE_MODEL = "haiku";

/**
 * Staging, committing and pushing the project's changes. Each is an explicit user action (a click); the staged
 * marks and the changes list are read again afterwards. A failure is a toast, since nothing was changed.
 */
export function useGitActions(projectPath: string) {
  const queryClient = useQueryClient();
  const workspaceId = useActiveWorkspaceId();
  const removeOpenFiles = useRemoveOpenFiles();
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: queryKeys.gitStatus(projectPath),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.projectChanges(projectPath),
      }),
    ]);
  const onError = (error: Error) => {
    toast.error(error.message);
  };

  const stage = useMutation({
    mutationFn: (paths: string[]) => stageFiles(projectPath, paths),
    onSuccess: refresh,
    onError,
  });
  const unstage = useMutation({
    mutationFn: (paths: string[]) => unstageFiles(projectPath, paths),
    onSuccess: refresh,
    onError,
  });
  const commit = useMutation({
    mutationFn: (message: string) => commitStaged(projectPath, message),
    onSuccess: async (commit) => {
      await refresh();
      toast.info(`Committed ${commit.id}: ${commit.summary}`);
    },
    onError,
  });

  const push = useMutation({
    mutationFn: () => pushProject(projectPath),
    onSuccess: async () => {
      await refresh();
      toast.info("Pushed to the remote.");
    },
    onError,
  });
  const revert = useMutation({
    mutationFn: (paths: string[]) => revertFiles(projectPath, paths),
    // The files changed on disk behind any open editor, so their tabs close (the editor would show stale text).
    onSuccess: async (_, paths) => {
      if (workspaceId !== null) for (const path of paths) removeOpenFiles(workspaceId, path);
      await Promise.all([
        refresh(),
        queryClient.invalidateQueries({ queryKey: queryKeys.directories(projectPath) }),
      ]);
    },
    onError,
  });
  const suggest = useMutation({
    mutationFn: () => {
      if (workspaceId === null) throw new Error("Select a workspace first.");
      return suggestCommitMessage(projectPath, workspaceId, COMMIT_MESSAGE_MODEL);
    },
    onError,
  });

  return {
    stage: (paths: string[]) => {
      stage.mutate(paths);
    },
    unstage: (paths: string[]) => {
      unstage.mutate(paths);
    },
    /** Resolves `true` when the commit was made (so the message box can be cleared), `false` when it failed. */
    commit: (message: string) =>
      commit.mutateAsync(message).then(
        () => true,
        () => false,
      ),
    /** Pushes the branch (publishing it the first time); a failure is a toast. */
    push: () => {
      push.mutate();
    },
    isPushing: push.isPending,
    /** Discards these paths' changes (after the user confirmed); rejects with the reason. */
    revert: (paths: string[]) => revert.mutateAsync(paths),
    /** Asks the agent for a commit message for what is staged; resolves it, or `null` when it could not. */
    suggestMessage: () =>
      suggest.mutateAsync().then(
        (message) => message,
        () => null,
      ),
    isSuggesting: suggest.isPending,
    isCommitting: commit.isPending,
  };
}
