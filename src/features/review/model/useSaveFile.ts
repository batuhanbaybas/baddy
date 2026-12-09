import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/tauri";
import { writeProjectFile } from "@/features/review/api/files";

export type SaveFileInput = {
  relativePath: string;
  text: string;
  /** The version the text was read with; `null` overwrites whatever is on disk (the user chose "Overwrite"). */
  expectedVersion: string | null;
};

/** Saves a file (explicit user action only); resolves with its new version. A successful save refreshes the changes list. */
export function useSaveFile(projectPath: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ relativePath, text, expectedVersion }: SaveFileInput) =>
      writeProjectFile(projectPath, relativePath, text, expectedVersion),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.projectChanges(projectPath) }),
  });
}
