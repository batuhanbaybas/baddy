import { useEffect, useEffectEvent, useState } from "react";
import { toAppError } from "@/lib/tauri";
import { listProjectChanges } from "@/features/workspace/api/projects";
import type { ProjectChanges } from "@/shared/types";

/** How often the list is re-read while shown: the agent may be changing files in the background. */
export const CHANGES_POLL_MS = 4000;

export type ProjectChangesState =
  { status: "loading" } | { status: "loaded"; changes: ProjectChanges } | { status: "error"; message: string };

/**
 * The project's changes since its last commit, re-read every few seconds while the window is visible
 * and whenever it regains focus. Remount (`key={projectPath}`) to switch projects.
 */
export function useProjectChanges(projectPath: string) {
  const [state, setState] = useState<ProjectChangesState>({ status: "loading" });

  function read() {
    listProjectChanges(projectPath).then(
      (changes) => {
        setState({ status: "loaded", changes });
      },
      (error: unknown) => {
        setState({ status: "error", message: toAppError(error).message });
      },
    );
  }
  const readFromEffect = useEffectEvent(read);

  useEffect(() => {
    readFromEffect();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") readFromEffect();
    }, CHANGES_POLL_MS);
    const onFocus = () => {
      readFromEffect();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  return {
    state,
    refresh: read,
  };
}
