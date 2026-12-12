import { useProjects, useWorkspaceActions, useWorkspaceDialog, useWorkspaces } from "@/features/workspace/model/store";
import { AddProjectForm } from "@/features/workspace/ui/AddProjectForm";
import { DeleteWorkspaceConfirm } from "@/features/workspace/ui/DeleteWorkspaceConfirm";
import { NewWorkspaceForm } from "@/features/workspace/ui/NewWorkspaceForm";
import { RenameWorkspaceForm } from "@/features/workspace/ui/RenameWorkspaceForm";
import { RemoveProjectConfirm } from "@/features/workspace/ui/RemoveProjectConfirm";
import { Dialog } from "@/shared/ui";

/**
 * The one dialog for adding and removing projects and workspaces. It stays open while it moves from the
 * "Add project" step to "New workspace", so focus is not lost between steps; each step remounts with fresh state.
 */
export function WorkspaceDialog() {
  const dialog = useWorkspaceDialog();
  const projects = useProjects();
  const workspaces = useWorkspaces();
  const { closeDialog } = useWorkspaceActions();

  const content = (() => {
    switch (dialog?.kind) {
      case "addProject":
        return <AddProjectForm key={dialog.source ?? "any"} fixedSource={dialog.source} />;
      case "newWorkspace": {
        const project = projects.find((candidate) => candidate.id === dialog.projectId);
        return project && <NewWorkspaceForm key={project.id} project={project} />;
      }
      case "renameWorkspace": {
        const workspace = workspaces.find((candidate) => candidate.id === dialog.workspaceId);
        return workspace && <RenameWorkspaceForm key={workspace.id} workspace={workspace} />;
      }
      case "deleteWorkspace": {
        const workspace = workspaces.find((candidate) => candidate.id === dialog.workspaceId);
        return workspace && <DeleteWorkspaceConfirm key={workspace.id} workspace={workspace} />;
      }
      case "removeProject": {
        const project = projects.find((candidate) => candidate.id === dialog.projectId);
        const count = workspaces.filter((workspace) => workspace.projectId === dialog.projectId).length;
        return project && <RemoveProjectConfirm key={project.id} project={project} workspaceCount={count} />;
      }
      case undefined:
        return null;
    }
  })();

  return (
    <Dialog
      isOpen={Boolean(content)}
      onOpenChange={(isOpen) => {
        if (!isOpen) closeDialog();
      }}
      className={dialog?.kind === "addProject" ? "sm:max-w-md" : undefined}
    >
      {content}
    </Dialog>
  );
}
