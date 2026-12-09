import { useState } from "react";
import { FilePlus, FolderOpen, FolderPlus, FolderX, RefreshCw } from "lucide-react";
import { useActiveProject } from "@/features/workspace/model/store";
import { canMoveInto, joinPath, type EntryKind } from "@/features/workspace/lib/entries";
import { useFileTreeActions } from "@/features/workspace/model/useFileTreeActions";
import { NewEntryForm } from "@/features/workspace/ui/NewEntryForm";
import { useProjectFileTree } from "@/features/workspace/model/useProjectFileTree";
import type { LocalProject } from "@/shared/types";
import { ActionMenu, Button, Dialog, EmptyState, FileTree } from "@/shared/ui";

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
  const actions = useFileTreeActions(folder.path, { currentFilePath, onOpenFile });
  // Where a new file or folder is being named; the dialog is open while this is set.
  const [creating, setCreating] = useState<{ kind: EntryKind; parentDir: string } | null>(null);

  const parentDirectory = creating ? directories.get(creating.parentDir) : undefined;
  const siblings = parentDirectory?.status === "loaded" ? parentDirectory.entries.map((entry) => entry.name) : [];

  async function create({ kind, parentDir }: { kind: EntryKind; parentDir: string }, name: string) {
    const path = await (kind === "file" ? actions.createFile(parentDir, name) : actions.createFolder(parentDir, name));
    // Show the new entry: open its folder, and a new file in the editor.
    if (parentDir !== "") setExpandedPaths(new Set([...expandedPaths, parentDir]));
    setCreating(null);
    if (kind === "file") onOpenFile(path);
  }

  return (
    <div className="flex flex-col">
      <div className="flex h-8 items-center gap-1 pt-2 pr-2 pl-3">
        <span className="min-w-0 flex-1 truncate text-xs font-medium text-muted-foreground" title={folder.path}>
          {folder.name}
        </span>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="New file"
          onPress={() => {
            setCreating({ kind: "file", parentDir: "" });
          }}
        >
          <FilePlus aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="New folder"
          onPress={() => {
            setCreating({ kind: "folder", parentDir: "" });
          }}
        >
          <FolderPlus aria-hidden />
        </Button>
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
        onMove={actions.moveEntry}
        canMove={canMoveInto}
        renderFolderActions={(folderPath) => (
          <ActionMenu
            label={`Actions for ${folderPath}`}
            actions={[
              {
                id: "file",
                label: "New file here",
                icon: <FilePlus aria-hidden />,
                onAction: () => {
                  setCreating({ kind: "file", parentDir: folderPath });
                },
              },
              {
                id: "folder",
                label: "New folder here",
                icon: <FolderPlus aria-hidden />,
                onAction: () => {
                  setCreating({ kind: "folder", parentDir: folderPath });
                },
              },
            ]}
          />
        )}
      />
      <Dialog
        isOpen={creating !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setCreating(null);
        }}
      >
        {creating && (
          <NewEntryForm
            key={`${creating.kind}:${creating.parentDir}`}
            kind={creating.kind}
            parentName={creating.parentDir === "" ? folder.name : joinPath("", creating.parentDir)}
            siblings={siblings}
            onCreate={(name) => create(creating, name)}
          />
        )}
      </Dialog>
    </div>
  );
}
