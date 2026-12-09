import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { initialOf } from "@/features/workspace/lib/initial";
import {
  useActiveWorkspaceId,
  useProjects,
  useWorkspaceActions,
  useWorkspaces,
} from "@/features/workspace/model/store";
import { Button } from "@/shared/ui";

/** A tooltip (the browser's `title`) around a button; the button itself keeps its accessible name. */
function Tip({ text, children }: { text: string; children: ReactNode }) {
  return <span title={text}>{children}</span>;
}

/**
 * The workspaces list while the left pane is collapsed to a rail: each project as a small badge with its
 * workspaces under it (a badge with the first letter; the active one is filled), then "new workspace" and
 * "add project". Names show as tooltips and are the buttons' accessible names.
 */
export function CompactWorkspaces() {
  const projects = useProjects();
  const workspaces = useWorkspaces();
  const activeWorkspaceId = useActiveWorkspaceId();
  const { selectWorkspace, openAddProject, openNewWorkspace } = useWorkspaceActions();

  return (
    <div className="flex flex-col items-center gap-3 px-2 py-3">
      {projects.map((project) => (
        <section key={project.id} aria-label={project.name} className="flex flex-col items-center gap-1">
          <span
            title={project.name}
            className="flex size-8 items-center justify-center rounded-lg bg-muted text-xs font-semibold text-muted-foreground"
          >
            {initialOf(project.name)}
          </span>
          {workspaces
            .filter((workspace) => workspace.projectId === project.id)
            .map((workspace) => (
              <Tip key={workspace.id} text={`${workspace.name} in ${project.name}`}>
                <Button
                  variant={workspace.id === activeWorkspaceId ? "secondary" : "ghost"}
                  size="icon-sm"
                  aria-label={`${workspace.name} (workspace)`}
                  aria-current={workspace.id === activeWorkspaceId}
                  onPress={() => {
                    selectWorkspace(workspace.id);
                  }}
                >
                  <span className="text-xs">{initialOf(workspace.name)}</span>
                </Button>
              </Tip>
            ))}
          <Tip text="New workspace">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`New workspace in ${project.name}`}
              className="text-muted-foreground"
              onPress={() => {
                openNewWorkspace(project.id);
              }}
            >
              <Plus aria-hidden />
            </Button>
          </Tip>
        </section>
      ))}
      <Tip text="Add project">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Add project"
          className="text-muted-foreground"
          onPress={openAddProject}
        >
          <Plus aria-hidden />
        </Button>
      </Tip>
    </div>
  );
}
