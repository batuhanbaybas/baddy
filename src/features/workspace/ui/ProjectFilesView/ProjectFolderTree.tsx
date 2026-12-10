import { useState } from "react";
import { FilePlus, FolderPlus, RefreshCw } from "lucide-react";
import { canMoveInto, parentDir, type EntryKind } from "@/features/workspace/lib/entries";
import { useFileTreeActions } from "@/features/workspace/model/useFileTreeActions";
import { useProjectFileTree } from "@/features/workspace/model/useProjectFileTree";
import type { LocalProject } from "@/shared/types";
import { ActionMenu, Button, FileTree } from "@/shared/ui";
import { EntryDialog, type PendingEntryAction } from "./EntryDialog";
import { entryActions, type EntryHandlers } from "./entryActions";

export type ProjectFolderTreeProps = {
  folder: LocalProject;
  currentFilePath: string | null;
  onOpenFile: (path: string) => void;
  onCurrentFileRemoved: () => void;
};

/** One project folder as a tree with its file actions: new file/folder, move (drag) and delete (to the Trash). */
export function ProjectFolderTree({
  folder,
  currentFilePath,
  onOpenFile,
  onCurrentFileRemoved,
}: ProjectFolderTreeProps) {
  const { directories, expandedPaths, setExpandedPaths, refresh } = useProjectFileTree(folder.path);
  const actions = useFileTreeActions(folder.path, { currentFilePath, onOpenFile, onCurrentFileRemoved });
  // The dialog is open while this is set: naming a new entry, or confirming a delete.
  const [pending, setPending] = useState<PendingEntryAction | null>(null);

  const handlers: EntryHandlers = {
    onNewFile: (parentDir) => {
      setPending({ type: "create", kind: "file", parentDir });
    },
    onNewFolder: (parentDir) => {
      setPending({ type: "create", kind: "folder", parentDir });
    },
    onRename: (path, kind) => {
      setPending({ type: "rename", kind, path });
    },
    onDuplicate: (path, kind) => {
      void duplicate(path, kind);
    },
    onDelete: (path, kind) => {
      setPending({ type: "delete", kind: kind === "file" ? "file" : "folder", path });
    },
  };

  async function create(kind: EntryKind, parentDir: string, name: string) {
    const path = await (kind === "file" ? actions.createFile(parentDir, name) : actions.createFolder(parentDir, name));
    // Show the new entry: open its folder, and a new file in the editor.
    if (parentDir !== "") setExpandedPaths(new Set([...expandedPaths, parentDir]));
    setPending(null);
    if (kind === "file") onOpenFile(path);
  }

  async function duplicate(path: string, kind: EntryKind) {
    const copy = await actions.duplicateEntry(path).catch(() => null);
    if (copy === null) return;
    // Show the copy: open its folder, and a copied file in the editor.
    const parent = parentDir(copy);
    if (parent !== "") setExpandedPaths(new Set([...expandedPaths, parent]));
    if (kind === "file") onOpenFile(copy);
  }

  const parentOfPending =
    pending?.type === "create" ? pending.parentDir : pending?.type === "rename" ? parentDir(pending.path) : null;
  const parentDirectory = parentOfPending === null ? undefined : directories.get(parentOfPending);
  const siblings = parentDirectory?.status === "loaded" ? parentDirectory.entries.map((entry) => entry.name) : [];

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
            handlers.onNewFile("");
          }}
        >
          <FilePlus aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="New folder"
          onPress={() => {
            handlers.onNewFolder("");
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
        contextActions={(target) => entryActions(target, handlers)}
        renderFolderActions={(folderPath) => (
          <ActionMenu
            label={`Actions for ${folderPath}`}
            actions={entryActions({ kind: "folder", path: folderPath }, handlers)}
          />
        )}
      />
      <EntryDialog
        pending={pending}
        folderName={folder.name}
        siblings={siblings}
        onClose={() => {
          setPending(null);
        }}
        onCreate={create}
        onRename={actions.renameEntry}
        onDelete={actions.deleteEntry}
      />
    </div>
  );
}
