import { FolderOpen, FolderX, RefreshCw } from "lucide-react";
import { useActiveProject } from "@/features/workspace/model/store";
import { useProjectFileTree } from "@/features/workspace/model/useProjectFileTree";
import type { LocalProject } from "@/shared/types";
import { Button, EmptyState, FileTree } from "@/shared/ui";

export type ProjectFilesViewProps = {
  /** The file open in the editor (project-relative), highlighted in the tree. */
  currentFilePath: string | null;
  onOpenFile: (path: string) => void;
};

/** The active workspace's project folder as a tree (read-only; `.gitignore`d entries are hidden). */
export function ProjectFilesView({ currentFilePath, onOpenFile }: ProjectFilesViewProps) {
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
    <FolderTree
      key={project.folder.path}
      folder={project.folder}
      currentFilePath={currentFilePath}
      onOpenFile={onOpenFile}
    />
  );
}

function FolderTree({ folder, currentFilePath, onOpenFile }: ProjectFilesViewProps & { folder: LocalProject }) {
  const { directories, expandedPaths, setExpandedPaths, refresh } = useProjectFileTree(folder.path);

  return (
    <div className="flex flex-col">
      <div className="flex h-8 items-center gap-2 pt-2 pr-2 pl-3">
        <span className="min-w-0 flex-1 truncate text-xs font-medium text-muted-foreground" title={folder.path}>
          {folder.name}
        </span>
        <Button variant="ghost" size="icon-xs" aria-label="Refresh files" onPress={refresh}>
          <RefreshCw aria-hidden />
        </Button>
      </div>
      <FileTree
        label={`Files in ${folder.name}`}
        directories={directories}
        expandedPaths={expandedPaths}
        onExpandedChange={setExpandedPaths}
        currentPath={currentFilePath}
        onOpenFile={onOpenFile}
      />
    </div>
  );
}
