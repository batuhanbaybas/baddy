import { FolderOpen } from "lucide-react";
import { EmptyState, Panel } from "@/shared/ui";

/** Left pane: the list of opened workspaces (project folders). Placeholder until workspaces exist. */
export function WorkspacesPanel() {
  return (
    <Panel title="Workspaces" surface="sidebar">
      <EmptyState
        icon={<FolderOpen aria-hidden />}
        title="No workspace open yet"
        description="Open a project folder to review the agent's changes."
      />
    </Panel>
  );
}
