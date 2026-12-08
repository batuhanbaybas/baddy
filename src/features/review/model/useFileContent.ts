import { useEffect, useState } from "react";
import { toAppError } from "@/lib/tauri";
import { readProjectFile } from "@/features/review/api/files";
import type { FileContent } from "@/shared/types";

export type FileContentState =
  { status: "loading" } | { status: "loaded"; content: FileContent } | { status: "error"; message: string };

/** Reads one file on mount. Remount (e.g. `key={path}`) to read another. */
export function useFileContent(projectPath: string, filePath: string): FileContentState {
  const [state, setState] = useState<FileContentState>({ status: "loading" });

  useEffect(() => {
    let isCurrent = true;
    readProjectFile(projectPath, filePath).then(
      (content) => {
        if (isCurrent) setState({ status: "loaded", content });
      },
      (error: unknown) => {
        if (isCurrent) setState({ status: "error", message: toAppError(error).message });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [projectPath, filePath]);

  return state;
}
