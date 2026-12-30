import { FolderOpen, FolderX, Plus } from "lucide-react";
import { useWorkspaceActions } from "@/features/workspace/model/store";
import type { Project } from "@/features/workspace/model/workspaces";
import { ActionMenu, Button, IconTooltip } from "@/shared/ui";

export type ProjectActionsProps = {
  project: Project;
  /** Keys (CodeMirror notation) for a new workspace, shown in the tooltip. */
  newWorkspaceKey: string;
  /** Leaves the project; it stays in the list with its workspaces. */
  onCloseProject: () => void;
};

/** The controls beside the project's name: a new workspace, and what else can be done with projects. */
export function ProjectActions({ project, newWorkspaceKey, onCloseProject }: ProjectActionsProps) {
  const { openNewWorkspace, openAddProject } = useWorkspaceActions();
  return (
    <>
      <IconTooltip label="New workspace" shortcut={newWorkspaceKey}>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="New workspace"
          onPress={() => {
            openNewWorkspace(project.id);
          }}
        >
          <Plus aria-hidden />
        </Button>
      </IconTooltip>
      <ActionMenu
        label={`Project actions for ${project.name}`}
        actions={[
          {
            id: "add",
            label: "Add another project…",
            icon: <FolderOpen aria-hidden />,
            onAction: () => {
              openAddProject();
            },
          },
          { id: "close", label: "Close project", icon: <FolderX aria-hidden />, onAction: onCloseProject },
        ]}
      />
    </>
  );
}
