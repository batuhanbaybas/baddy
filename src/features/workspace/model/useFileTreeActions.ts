import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/tauri";
import { createProjectFile, createProjectFolder, moveProjectEntry } from "@/features/workspace/api/projects";
import { useActiveWorkspaceId } from "@/features/workspace/model/store";
import { useMoveOpenFiles } from "@/features/workspace/model/openFilesStore";
import { pathAfterMove } from "@/features/workspace/lib/entries";
import { toast } from "@/shared/ui";

export type FileTreeActionsOptions = {
  /** The file open in the editor; when it (or its folder) moves, `onOpenFile` is called with its new path. */
  currentFilePath: string | null;
  onOpenFile: (path: string) => void;
};

/**
 * What the file tree can do to the project folder: new file, new folder, move. Each is an explicit
 * user action; the tree and the changes list are read again afterwards. A failed move is a toast
 * (the entry did not move); creating reports its error to the form, which shows it by the name field.
 */
export function useFileTreeActions(projectPath: string, { currentFilePath, onOpenFile }: FileTreeActionsOptions) {
  const queryClient = useQueryClient();
  const workspaceId = useActiveWorkspaceId();
  const moveOpenFiles = useMoveOpenFiles();

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.directories(projectPath) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.projectChanges(projectPath) }),
    ]);

  const createFile = useMutation({
    mutationFn: ({ parentDir, name }: { parentDir: string; name: string }) =>
      createProjectFile(projectPath, parentDir, name),
    onSuccess: refresh,
  });
  const createFolder = useMutation({
    mutationFn: ({ parentDir, name }: { parentDir: string; name: string }) =>
      createProjectFolder(projectPath, parentDir, name),
    onSuccess: refresh,
  });
  const move = useMutation({
    mutationFn: ({ from, toDir }: { from: string; toDir: string }) => moveProjectEntry(projectPath, from, toDir),
    onSuccess: async (to, { from }) => {
      if (workspaceId !== null) moveOpenFiles(workspaceId, from, to);
      await refresh();
      if (currentFilePath !== null) {
        const now = pathAfterMove(currentFilePath, from, to);
        if (now !== currentFilePath) onOpenFile(now);
      }
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  return {
    createFile: (parentDir: string, name: string) => createFile.mutateAsync({ parentDir, name }),
    createFolder: (parentDir: string, name: string) => createFolder.mutateAsync({ parentDir, name }),
    moveEntry: (from: string, toDir: string) => {
      move.mutate({ from, toDir });
    },
  };
}
