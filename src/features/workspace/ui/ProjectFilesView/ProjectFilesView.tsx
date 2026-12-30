import { FolderOpen, FolderX } from "lucide-react";
import { useActiveProject } from "@/features/workspace/model/store";
import { EmptyState } from "@/shared/ui";
import { ProjectFolderTree } from "./ProjectFolderTree";

export type ProjectFilesViewProps = {
  /** The file open in the editor (project-relative), highlighted in the tree. */
  currentFilePath: string | null;
  onOpenFile: (path: string) => void;
  /** The open file was deleted: show something else (the agent panel). */
  onCurrentFileRemoved: () => void;
};

/** The active workspace's project folder as a tree (hidden and `.gitignore`d entries included). */
export function ProjectFilesView({ currentFilePath, onOpenFile, onCurrentFileRemoved }: ProjectFilesViewProps) {
  const project = useActiveProject();

  if (!project) {
    return (
      <EmptyState
        icon={<FolderOpen aria-hidden />}
        title="No workspace selected"
        description="Select or create a workspace to see its project's files."
      />
    );
  }
  if (!project.folder) {
    return (
      <EmptyState
        icon={<FolderX aria-hidden />}
        title="No local folder"
        description={`${project.name} is not linked to a folder on this computer yet.`}
      />
    );
  }
  return (
    <ProjectFolderTree
      key={project.folder.path}
      folder={project.folder}
      currentFilePath={currentFilePath}
      onOpenFile={onOpenFile}
      onCurrentFileRemoved={onCurrentFileRemoved}
    />
  );
}
