import { FileDiff, FolderOpen } from "lucide-react";
import { useActiveProject } from "@/features/workspace/model/store";
import { ChangeList } from "@/features/workspace/ui/ChangedFilesView/ChangeList";
import { EmptyState } from "@/shared/ui";

export type ChangedFilesViewProps = {
  /** The file open in the editor (project-relative), highlighted in the list. */
  currentFilePath: string | null;
  onOpenFile: (path: string) => void;
  /** The open file was reverted away: leave it. */
  onCurrentFileRemoved: () => void;
};

/** What the agent changed in the active workspace's project since its last commit. */
export function ChangedFilesView(props: ChangedFilesViewProps) {
  const project = useActiveProject();

  if (!project) {
    return (
      <EmptyState
        icon={<FolderOpen aria-hidden />}
        title="No workspace selected"
        description="Select or create a workspace to see what the agent changed."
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
  return <ChangeList key={project.folder.path} folder={project.folder} {...props} />;
}
