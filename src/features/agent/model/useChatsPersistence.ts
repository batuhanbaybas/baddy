import { useEffect, useState } from "react";
import { isDesktopApp, toAppError } from "@/lib/tauri";
import { loadChats, saveChats } from "@/features/agent/api/chats";
import { parseChatsFile, toChatsFile } from "@/features/agent/lib/chatsFile";
import { useChatsStore } from "@/features/agent/model/chats";
import type { AppError } from "@/shared/types";

/** How long after the last change the chats are written (a streaming answer changes them many times a second). */
const SAVE_DELAY_MS = 800;

/**
 * Loads the workspace's saved chats when it becomes active, and writes them back (debounced) whenever they
 * change. Nothing is written until the load succeeded, so a file that could not be read is never replaced by an
 * empty one. Returns the last load or save failure, or `null`.
 */
export function useChatsPersistence(workspaceId: string | null, projectPath: string | null): AppError | null {
  const [failure, setFailure] = useState<{ key: string; error: AppError } | null>(null);
  const key = workspaceId === null || projectPath === null ? null : `${workspaceId}\u0000${projectPath}`;

  useEffect(() => {
    if (workspaceId === null || projectPath === null || key === null || !isDesktopApp()) return;
    let cancelled = false;
    let timer: number | undefined;
    let ready = false;
    // What is on disk (or `null` when nothing was ever written), to skip saves that change nothing.
    let saved: unknown = null;
    const fail = (error: unknown) => {
      if (!cancelled) setFailure({ key, error: toAppError(error) });
    };
    const current = () => useChatsStore.getState().byWorkspace[workspaceId];

    const write = () => {
      window.clearTimeout(timer);
      timer = undefined;
      const workspace = current();
      if (!ready || workspace === undefined || workspace === saved) return;
      saved = workspace;
      saveChats(projectPath, workspaceId, toChatsFile(workspaceId, workspace)).then(
        () => {
          if (!cancelled) setFailure((previous) => (previous?.key === key ? null : previous));
        },
        (error: unknown) => {
          saved = null;
          fail(error);
        },
      );
    };

    loadChats(projectPath, workspaceId).then((value) => {
      if (cancelled) return;
      const chats = parseChatsFile(value);
      if (chats) useChatsStore.getState().mergeSaved(workspaceId, chats);
      ready = true;
      // A file that was read is already "saved"; chats started while it was loading are written.
      saved = chats ? current() : null;
      if (current() !== undefined && current() !== saved) timer = window.setTimeout(write, SAVE_DELAY_MS);
    }, fail);

    const unsubscribe = useChatsStore.subscribe((state, previous) => {
      if (state.byWorkspace[workspaceId] === previous.byWorkspace[workspaceId]) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(write, SAVE_DELAY_MS);
    });

    return () => {
      unsubscribe();
      // Leaving the workspace (or closing the window soon after) must not lose the last change.
      if (timer !== undefined) write();
      cancelled = true;
    };
  }, [workspaceId, projectPath, key]);

  return failure !== null && failure.key === key ? failure.error : null;
}
