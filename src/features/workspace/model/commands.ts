import { useWorkspaceActions } from "@/features/workspace/model/store";

/**
 * "New workspace" as a command for the app shell (e.g. a keyboard shortcut): opens the dialog for the
 * current project, or "Add project" when there is none.
 */
export function useOpenNewWorkspace(): () => void {
  const { openNewWorkspace } = useWorkspaceActions();
  return () => {
    openNewWorkspace();
  };
}
