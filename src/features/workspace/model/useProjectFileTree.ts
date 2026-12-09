import { useState } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/tauri";
import { directoryQueryOptions } from "@/features/workspace/api/queries";
import { directoryState } from "@/features/workspace/model/fileTree";
import type { FileTreeDirectory } from "@/shared/ui";

/**
 * File tree state for one project folder: the root is read on mount, every other folder while it is open
 * (a folder that failed is read again when reopened). Remount (e.g. `key={projectPath}`) to switch projects.
 */
export function useProjectFileTree(projectPath: string) {
  const queryClient = useQueryClient();
  const [expandedPaths, setExpandedPaths] = useState<ReadonlySet<string>>(() => new Set());

  const paths = ["", ...[...expandedPaths].filter((path) => path !== "")];
  const results = useQueries({
    queries: paths.map((path) => directoryQueryOptions(projectPath, path)),
  });
  const directories = new Map<string, FileTreeDirectory>(
    paths.map((path, index) => {
      const result = results[index];
      return [path, result ? directoryState(result) : { status: "loading" }];
    }),
  );

  return {
    directories,
    expandedPaths,
    setExpandedPaths: (next: Set<string>) => {
      setExpandedPaths(next);
    },
    /** Reads the root and every open folder again (the agent may have changed files). */
    refresh: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.directories(projectPath) });
    },
  };
}
