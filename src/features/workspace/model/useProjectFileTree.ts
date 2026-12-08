import { useEffect, useEffectEvent, useState } from "react";
import { toAppError } from "@/lib/tauri";
import { listProjectDirectory } from "@/features/workspace/api/projects";
import { foldersToLoad, foldersToRefresh } from "@/features/workspace/model/fileTree";
import type { FileTreeDirectory } from "@/shared/ui";

/**
 * File tree state for one project folder: the root is read on mount, every other folder the first time it
 * is opened. Remount (e.g. `key={projectPath}`) to switch projects.
 */
export function useProjectFileTree(projectPath: string) {
  const [directories, setDirectories] = useState<ReadonlyMap<string, FileTreeDirectory>>(
    () => new Map([["", { status: "loading" }]]),
  );
  const [expandedPaths, setExpandedPaths] = useState<ReadonlySet<string>>(() => new Set());

  function setDirectory(path: string, directory: FileTreeDirectory) {
    setDirectories((current) => new Map(current).set(path, directory));
  }

  function read(path: string) {
    listProjectDirectory(projectPath, path).then(
      (entries) => {
        setDirectory(path, { status: "loaded", entries });
      },
      (error: unknown) => {
        setDirectory(path, {
          status: "error",
          message: toAppError(error).message,
        });
      },
    );
  }

  function load(paths: readonly string[]) {
    if (paths.length === 0) return;
    setDirectories((current) => {
      const next = new Map(current);
      for (const path of paths) next.set(path, { status: "loading" });
      return next;
    });
    paths.forEach(read);
  }

  // The root starts as "loading" in the initial state, so only the read happens on mount.
  const readRoot = useEffectEvent(() => {
    read("");
  });
  useEffect(() => {
    readRoot();
  }, []);

  return {
    directories,
    expandedPaths,
    setExpandedPaths: (next: Set<string>) => {
      load(foldersToLoad(expandedPaths, next, directories));
      setExpandedPaths(next);
    },
    /** Reads the root and every open folder again (the agent may have changed files). */
    refresh: () => {
      load(foldersToRefresh(expandedPaths));
    },
  };
}
