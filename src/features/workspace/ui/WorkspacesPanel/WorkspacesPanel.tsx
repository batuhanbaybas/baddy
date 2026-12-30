import type { ReactNode } from "react";
import { CloudDownload, Copy, FolderGit2, FolderOpen, GitBranch, Pencil, Plus, Trash2 } from "lucide-react";
import {
  useActiveWorkspaceId,
  useVisibleProjects,
  useWorkspaceActions,
  useWorkspaces,
} from "@/features/workspace/model/store";
import type { ProjectSource } from "@/features/workspace/model/workspaces";
import { ChatList, useAgentActivities } from "@/features/agent";
import { AgentActivityDot } from "@/features/workspace/ui/AgentActivityDot";
import { CompactWorkspaces } from "@/features/workspace/ui/CompactWorkspaces";
import { ProjectActions } from "@/features/workspace/ui/WorkspacesPanel/ProjectActions";
import { WorkspaceDialog } from "@/features/workspace/ui/WorkspaceDialog";
import {
  ActionMenu,
  type ActionMenuAction,
  Button,
  EmptyState,
  NavMenuItem,
  Panel,
  SelectableList,
  useCompactNav,
} from "@/shared/ui";

const sourceIcons: Record<ProjectSource, ReactNode> = {
  local: <FolderGit2 aria-hidden />,
  github: <CloudDownload aria-hidden />,
};

/** Left pane: this window's project and its workspaces (one per task), plus their dialogs. */
export type WorkspacesPanelProps = {
  /** Keys (CodeMirror notation) for a new workspace. */
  newWorkspaceKey: string;
  onCloseProject: () => void;
};

export function WorkspacesPanel({ newWorkspaceKey, onCloseProject }: WorkspacesPanelProps) {
  const compact = useCompactNav();
  const projects = useVisibleProjects();
  const workspaces = useWorkspaces();
  const activeWorkspaceId = useActiveWorkspaceId();
  const activities = useAgentActivities();
  const {
    selectWorkspace,
    openAddProject,
    openNewWorkspace,
    openRenameWorkspace,
    duplicateWorkspace,
    confirmDeleteWorkspace,
  } = useWorkspaceActions();

  const workspaceActions = (id: string): ActionMenuAction[] => [
    {
      id: "rename",
      label: "Rename workspace",
      icon: <Pencil aria-hidden />,
      onAction: () => {
        openRenameWorkspace(id);
      },
    },
    {
      id: "duplicate",
      label: "Duplicate workspace",
      icon: <Copy aria-hidden />,
      onAction: () => {
        duplicateWorkspace(id);
      },
    },
    {
      id: "delete",
      label: "Delete workspace",
      icon: <Trash2 aria-hidden />,
      variant: "destructive",
      onAction: () => {
        confirmDeleteWorkspace(id);
      },
    },
  ];

  // Collapsed to a rail: just badges (the dialogs stay available).
  if (compact) {
    return (
      <>
        <CompactWorkspaces />
        <WorkspaceDialog />
      </>
    );
  }

  // Each window shows one project, so the pane is that project: its name on top, its workspaces below.
  const project = projects[0];
  if (!project) {
    return (
      <Panel title="Workspaces" surface="sidebar">
        <EmptyState
          icon={<FolderOpen aria-hidden />}
          title="No project open"
          description="Open a project, then create a workspace for each task you give the agent."
          action={
            <Button
              variant="outline"
              size="sm"
              onPress={() => {
                openAddProject();
              }}
            >
              <Plus aria-hidden />
              Add project
            </Button>
          }
        />
        <WorkspaceDialog />
      </Panel>
    );
  }

  const own = workspaces.filter((workspace) => workspace.projectId === project.id);
  return (
    <Panel
      title={project.name}
      titleStyle="name"
      icon={sourceIcons[project.source]}
      surface="sidebar"
      actions={<ProjectActions project={project} newWorkspaceKey={newWorkspaceKey} onCloseProject={onCloseProject} />}
    >
      <div className="flex flex-col gap-1 p-2">
        {own.length === 0 ? (
          <NavMenuItem
            icon={<Plus aria-hidden />}
            label="Create a workspace"
            onPress={() => {
              openNewWorkspace(project.id);
            }}
            className="text-muted-foreground"
          />
        ) : (
          <SelectableList
            label={`Workspaces in ${project.name}`}
            icon={<GitBranch aria-hidden />}
            items={own.map((workspace) => ({ id: workspace.id, label: workspace.name }))}
            selectedId={activeWorkspaceId}
            onSelect={selectWorkspace}
            renderEnd={(item) => <AgentActivityDot activity={activities[item.id]} />}
            renderActions={(item) => (
              <ActionMenu label={`Workspace actions for ${item.label}`} actions={workspaceActions(item.id)} />
            )}
            contextActions={(item) => workspaceActions(item.id)}
            className="p-0"
          />
        )}
        {activeWorkspaceId !== null && own.some((workspace) => workspace.id === activeWorkspaceId) && (
          <ChatList workspaceId={activeWorkspaceId} />
        )}
      </div>
      <WorkspaceDialog />
    </Panel>
  );
}
