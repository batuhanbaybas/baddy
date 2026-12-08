import { useWorkspaceActions } from "@/features/workspace/model/store";
import type { Project } from "@/features/workspace/model/workspaces";
import { DialogForm } from "@/shared/ui";

/** Confirms removing a project and its workspaces from baddy. The folder on disk is never deleted. */
export function RemoveProjectConfirm({ project, workspaceCount }: { project: Project; workspaceCount: number }) {
  const { removeProject, closeDialog } = useWorkspaceActions();
  const workspaces = workspaceCount === 1 ? "its workspace" : `its ${String(workspaceCount)} workspaces`;

  return (
    <DialogForm
      title="Remove project?"
      description={
        <>
          <span className="font-medium text-foreground">{project.name}</span>
          {workspaceCount > 0 ? ` and ${workspaces} will be removed from baddy.` : " will be removed from baddy."} The
          project folder and its files stay on your disk.
        </>
      }
      submitLabel="Remove project"
      submitVariant="destructive"
      onSubmit={() => {
        removeProject(project.id);
        closeDialog();
      }}
    />
  );
}
