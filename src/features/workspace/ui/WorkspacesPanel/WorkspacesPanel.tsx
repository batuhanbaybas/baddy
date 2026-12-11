import type { ReactNode } from "react";
import {
  CloudDownload,
  Copy,
  FolderGit2,
  FolderOpen,
  FolderMinus,
  GitBranch,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  useActiveWorkspaceId,
  useProjects,
  useWorkspaceActions,
  useWorkspaces,
} from "@/features/workspace/model/store";
import type { ProjectSource } from "@/features/workspace/model/workspaces";
import { ChatList, useAgentActivities } from "@/features/agent";
import { AgentActivityDot } from "@/features/workspace/ui/AgentActivityDot";
import { CompactWorkspaces } from "@/features/workspace/ui/CompactWorkspaces";
import { WorkspaceDialog } from "@/features/workspace/ui/WorkspaceDialog";
import {
  ActionMenu,
  type ActionMenuAction,
  Button,
  EmptyState,
  NavMenuItem,
  Panel,
  SelectableList,
  SidebarGroup,
  useCompactNav,
} from "@/shared/ui";

const sourceIcons: Record<ProjectSource, ReactNode> = {
  local: <FolderGit2 aria-hidden />,
  github: <CloudDownload aria-hidden />,
};

/** Left pane: projects, each with its workspaces (one per task), plus the add-project / new-workspace dialogs. */
export function WorkspacesPanel() {
  const compact = useCompactNav();
  const projects = useProjects();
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
    confirmRemoveProject,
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

  return (
    <Panel
      title="Workspaces"
      surface="sidebar"
      actions={
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="Add project"
          onPress={openAddProject}
        >
          <Plus aria-hidden />
        </Button>
      }
    >
      {projects.length === 0 ? (
        <EmptyState
          icon={<FolderOpen aria-hidden />}
          title="No projects yet"
          description="Add a project, then create a workspace for each task you give the agent."
          action={
            <Button variant="outline" size="sm" onPress={openAddProject}>
              <Plus aria-hidden />
              Add project
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3 p-2">
          {projects.map((project) => {
            const projectWorkspaces = workspaces.filter(
              (workspace) => workspace.projectId === project.id,
            );
            return (
              <SidebarGroup
                key={project.id}
                title={project.name}
                icon={sourceIcons[project.source]}
                actions={
                  <ActionMenu
                    label={`Project actions for ${project.name}`}
                    actions={[
                      {
                        id: "remove",
                        label: "Remove project",
                        icon: <FolderMinus aria-hidden />,
                        variant: "destructive",
                        onAction: () => {
                          confirmRemoveProject(project.id);
                        },
                      },
                    ]}
                  />
                }
              >
                {projectWorkspaces.length > 0 && (
                  <SelectableList
                    label={`Workspaces in ${project.name}`}
                    icon={<GitBranch aria-hidden />}
                    items={projectWorkspaces.map((workspace) => ({
                      id: workspace.id,
                      label: workspace.name,
                    }))}
                    selectedId={activeWorkspaceId}
                    onSelect={selectWorkspace}
                    renderEnd={(item) => (
                      <AgentActivityDot activity={activities[item.id]} />
                    )}
                    renderActions={(item) => (
                      <ActionMenu
                        label={`Workspace actions for ${item.label}`}
                        actions={workspaceActions(item.id)}
                      />
                    )}
                    contextActions={(item) => workspaceActions(item.id)}
                    className="p-0"
                  />
                )}
                {activeWorkspaceId !== null &&
                  projectWorkspaces.some((w) => w.id === activeWorkspaceId) && (
                    <ChatList workspaceId={activeWorkspaceId} />
                  )}
                <NavMenuItem
                  icon={<Plus aria-hidden />}
                  label="New workspace"
                  aria-keyshortcuts="Meta+Shift+N Control+Shift+N"
                  onPress={() => {
                    openNewWorkspace(project.id);
                  }}
                  className="text-muted-foreground"
                />
              </SidebarGroup>
            );
          })}
        </div>
      )}
      <WorkspaceDialog />
    </Panel>
  );
}
