import { useWorkspaceActions } from "@/features/workspace/model/store";
import type { Workspace } from "@/features/workspace/model/workspaces";
import { DialogForm } from "@/shared/ui";

/** Confirms deleting a workspace. Only the list entry goes; the project's files stay as they are. */
export function DeleteWorkspaceConfirm({ workspace }: { workspace: Workspace }) {
  const { deleteWorkspace, closeDialog } = useWorkspaceActions();

  return (
    <DialogForm
      title="Delete workspace?"
      description={
        <>
          <span className="font-medium text-foreground">{workspace.name}</span> will be removed from the list. Files in
          the project folder are not changed.
        </>
      }
      submitLabel="Delete workspace"
      submitVariant="destructive"
      onSubmit={() => {
        deleteWorkspace(workspace.id);
        closeDialog();
      }}
    />
  );
}
