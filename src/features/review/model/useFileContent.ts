import { useQuery } from "@tanstack/react-query";
import { baseFileQueryOptions, fileQueryOptions } from "@/features/review/api/queries";
import { fileContentState, type FileContentState } from "@/features/review/lib/fileContentState";

/** Reads one file and its last-commit version (for the diff) while the component is mounted. */
export function useFileContent(projectPath: string, filePath: string): FileContentState {
  const file = useQuery(fileQueryOptions(projectPath, filePath));
  const base = useQuery(baseFileQueryOptions(projectPath, filePath));
  return fileContentState(file, base);
}
