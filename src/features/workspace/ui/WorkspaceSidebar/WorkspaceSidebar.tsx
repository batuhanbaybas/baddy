import type { ReactNode } from "react";
import { ChangedFilesView } from "@/features/workspace/ui/ChangedFilesView";
import { ReviewView } from "@/features/workspace/ui/ReviewView";
import { ProjectFilesView, type ProjectFilesViewProps } from "@/features/workspace/ui/ProjectFilesView";
import { TabbedPanel } from "@/shared/ui";

export type WorkspaceSidebarProps = ProjectFilesViewProps & {
  /** Controls at the right of the header, e.g. the button that hides this pane. */
  actions?: ReactNode;
};

/** Right pane: what the agent changed, the files the user reviewed, and the whole project as a file tree. */
export function WorkspaceSidebar({ actions, ...props }: WorkspaceSidebarProps) {
  return (
    <TabbedPanel
      label="Workspace views"
      actions={actions}
      tabs={[
        { id: "changes", label: "Changes", content: <ChangedFilesView {...props} /> },
        { id: "review", label: "Review", content: <ReviewView {...props} /> },
        {
          id: "files",
          label: "Files",
          content: <ProjectFilesView {...props} />,
        },
      ]}
    />
  );
}
