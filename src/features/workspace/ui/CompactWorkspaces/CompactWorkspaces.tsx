import { Plus } from "lucide-react";
import { useAgentActivities } from "@/features/agent";
import { AgentActivityDot } from "@/features/workspace/ui/AgentActivityDot";
import { initialOf } from "@/features/workspace/lib/initial";
import {
  useActiveWorkspaceId,
  useVisibleProjects,
  useWorkspaceActions,
  useWorkspaces,
} from "@/features/workspace/model/store";
import { Button, IconTooltip } from "@/shared/ui";

/**
 * The workspaces list while the left pane is collapsed to a rail: each project as a small badge with its
 * workspaces under it (a badge with the first letter; the active one is filled), then "new workspace", or
 * "add project" while none is open. Names show as tooltips when the pointer rests on them and are the buttons' accessible names.
 */
export function CompactWorkspaces() {
  const projects = useVisibleProjects();
  const workspaces = useWorkspaces();
  const activeWorkspaceId = useActiveWorkspaceId();
  const activities = useAgentActivities();
  const { selectWorkspace, openAddProject, openNewWorkspace } = useWorkspaceActions();

  return (
    <div className="flex flex-col items-center gap-3 px-2 py-3">
      {projects.map((project) => (
        <section key={project.id} aria-label={project.name} className="flex flex-col items-center gap-1">
          <IconTooltip label={project.name} placement="right">
            <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-sm font-semibold text-muted-foreground">
              {initialOf(project.name)}
            </span>
          </IconTooltip>
          {workspaces
            .filter((workspace) => workspace.projectId === project.id)
            .map((workspace) => (
              <IconTooltip key={workspace.id} label={`${workspace.name} in ${project.name}`} placement="right">
                <Button
                  variant={workspace.id === activeWorkspaceId ? "secondary" : "ghost"}
                  size="icon-lg"
                  aria-label={`${workspace.name} (workspace)`}
                  aria-current={workspace.id === activeWorkspaceId}
                  onPress={() => {
                    selectWorkspace(workspace.id);
                  }}
                >
                  <span className="text-sm font-medium">{initialOf(workspace.name)}</span>
                  <AgentActivityDot activity={activities[workspace.id]} className="absolute top-1 right-1" />
                </Button>
              </IconTooltip>
            ))}
          <IconTooltip label="New workspace" placement="right">
            <Button
              variant="ghost"
              size="icon-lg"
              aria-label={`New workspace in ${project.name}`}
              className="text-muted-foreground"
              onPress={() => {
                openNewWorkspace(project.id);
              }}
            >
              <Plus aria-hidden className="size-5" />
            </Button>
          </IconTooltip>
        </section>
      ))}
      {/* With a project open, the only "+" is its new workspace; others are opened from "All projects". */}
      {projects.length === 0 && (
        <IconTooltip label="Add project" placement="right">
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Add project"
            className="text-muted-foreground"
            onPress={() => {
              openAddProject();
            }}
          >
            <Plus aria-hidden className="size-5" />
          </Button>
        </IconTooltip>
      )}
    </div>
  );
}
