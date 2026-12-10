import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/tauri";
import {
  createProjectFile,
  createProjectFolder,
  deleteProjectEntry,
  duplicateProjectEntry,
  moveProjectEntry,
  renameProjectEntry,
} from "@/features/workspace/api/projects";
import { useActiveWorkspaceId } from "@/features/workspace/model/store";
import { useMoveOpenFiles, useRemoveOpenFiles } from "@/features/workspace/model/openFilesStore";
import { useMoveReviewMarks } from "@/features/workspace/model/reviewedStore";
import { isInside, pathAfterMove } from "@/features/workspace/lib/entries";
import { toast } from "@/shared/ui";

export type FileTreeActionsOptions = {
  /** The file open in the editor; when it (or its folder) moves, `onOpenFile` is called with its new path. */
  currentFilePath: string | null;
  onOpenFile: (path: string) => void;
  /** The open file was deleted (itself or its folder): leave it. */
  onCurrentFileRemoved: () => void;
};

/**
 * What the file tree can do to the project folder: new file, new folder, rename, duplicate, move, delete (to the Trash). Each is an explicit
 * user action; the tree and the changes list are read again afterwards. A failed move is a toast
 * (the entry did not move); creating reports its error to the form, which shows it by the name field.
 */
export function useFileTreeActions(
  projectPath: string,
  { currentFilePath, onOpenFile, onCurrentFileRemoved }: FileTreeActionsOptions,
) {
  const queryClient = useQueryClient();
  const workspaceId = useActiveWorkspaceId();
  const moveOpenFiles = useMoveOpenFiles();
  const removeOpenFiles = useRemoveOpenFiles();
  const moveReviewMarks = useMoveReviewMarks();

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
      if (workspaceId !== null) {
        moveOpenFiles(workspaceId, from, to);
        moveReviewMarks(workspaceId, from, to);
      }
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

  const rename = useMutation({
    mutationFn: ({ path, newName }: { path: string; newName: string }) =>
      renameProjectEntry(projectPath, path, newName),
    // The same bookkeeping as a move: open tabs and the shown file follow the entry to its new path.
    onSuccess: async (to, { path }) => {
      if (workspaceId !== null) {
        moveOpenFiles(workspaceId, path, to);
        moveReviewMarks(workspaceId, path, to);
      }
      await refresh();
      if (currentFilePath !== null) {
        const now = pathAfterMove(currentFilePath, path, to);
        if (now !== currentFilePath) onOpenFile(now);
      }
    },
  });

  const duplicate = useMutation({
    mutationFn: (path: string) => duplicateProjectEntry(projectPath, path),
    onSuccess: refresh,
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const remove = useMutation({
    mutationFn: (path: string) => deleteProjectEntry(projectPath, path),
    onSuccess: async (_, path) => {
      if (workspaceId !== null) removeOpenFiles(workspaceId, path);
      await refresh();
      if (currentFilePath !== null && isInside(currentFilePath, path)) onCurrentFileRemoved();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  return {
    deleteEntry: (path: string) => remove.mutateAsync(path),
    createFile: (parentDir: string, name: string) => createFile.mutateAsync({ parentDir, name }),
    createFolder: (parentDir: string, name: string) => createFolder.mutateAsync({ parentDir, name }),
    /** Resolves with the new path; rejects with the reason (e.g. the name is taken), which the form shows. */
    renameEntry: (path: string, newName: string) => rename.mutateAsync({ path, newName }),
    /** Resolves with the copy's path (rejects after showing a toast). */
    duplicateEntry: (path: string) => duplicate.mutateAsync(path),
    moveEntry: (from: string, toDir: string) => {
      move.mutate({ from, toDir });
    },
  };
}
