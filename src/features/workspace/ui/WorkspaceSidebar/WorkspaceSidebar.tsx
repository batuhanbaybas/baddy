import { ChangedFilesView } from "@/features/workspace/ui/ChangedFilesView";
import { ProjectFilesView, type ProjectFilesViewProps } from "@/features/workspace/ui/ProjectFilesView";
import { TabbedPanel } from "@/shared/ui";

export type WorkspaceSidebarProps = ProjectFilesViewProps;

/** Right pane: what the agent changed, and the whole project as a file tree. */
export function WorkspaceSidebar(props: WorkspaceSidebarProps) {
  return (
    <TabbedPanel
      label="Workspace views"
      tabs={[
        { id: "changes", label: "Changes", content: <ChangedFilesView {...props} /> },
        {
          id: "files",
          label: "Files",
          content: <ProjectFilesView {...props} />,
        },
      ]}
    />
  );
}
