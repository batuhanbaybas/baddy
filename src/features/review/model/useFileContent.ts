import { useEffect, useState } from "react";
import { toAppError } from "@/lib/tauri";
import { readBaseFile, readProjectFile } from "@/features/review/api/files";
import type { AppError, BaseFile, FileContent } from "@/shared/types";

/** The "before" side of the diff; a failure to read it only costs the diff, never the file. */
export type BaseState = BaseFile | { kind: "error"; message: string };

export type FileContentState =
  | { status: "loading" }
  | { status: "loaded"; content: FileContent; base: BaseState }
  | { status: "error"; error: AppError };

/**
 * Reads one file and its last-commit version (for the diff) on mount. Remount (e.g. `key={path}`) to
 * read another.
 */
export function useFileContent(projectPath: string, filePath: string): FileContentState {
  const [state, setState] = useState<FileContentState>({ status: "loading" });

  useEffect(() => {
    let isCurrent = true;
    const base = readBaseFile(projectPath, filePath).catch((error: unknown): BaseState => ({
      kind: "error",
      message: toAppError(error).message,
    }));
    Promise.all([readProjectFile(projectPath, filePath), base]).then(
      ([content, baseFile]) => {
        if (isCurrent) setState({ status: "loaded", content, base: baseFile });
      },
      (error: unknown) => {
        if (isCurrent) setState({ status: "error", error: toAppError(error) });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [projectPath, filePath]);

  return state;
}
