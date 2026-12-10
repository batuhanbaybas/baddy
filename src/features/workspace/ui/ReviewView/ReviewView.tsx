import { FileDiff, FolderOpen } from "lucide-react";
import { useActiveProject, useActiveWorkspaceId } from "@/features/workspace/model/store";
import { ReviewList } from "@/features/workspace/ui/ReviewView/ReviewList";
import { EmptyState } from "@/shared/ui";

export type ReviewViewProps = {
  /** The file open in the editor (project-relative), highlighted in the list. */
  currentFilePath: string | null;
  onOpenFile: (path: string) => void;
};

/** Where the user checks off the files they reviewed, so they can see what is left and where they stopped. */
export function ReviewView(props: ReviewViewProps) {
  const project = useActiveProject();
  const workspaceId = useActiveWorkspaceId();

  if (!project || workspaceId === null) {
    return (
      <EmptyState
        icon={<FolderOpen aria-hidden />}
        title="No workspace selected"
        description="Select or create a workspace to review what the agent changed."
      />
    );
  }
  if (!project.folder) {
    return (
      <EmptyState
        icon={<FileDiff aria-hidden />}
        title="No local folder"
        description={`${project.name} is not linked to a folder on this computer yet.`}
      />
    );
  }
  return <ReviewList key={workspaceId} workspaceId={workspaceId} folder={project.folder} {...props} />;
}
