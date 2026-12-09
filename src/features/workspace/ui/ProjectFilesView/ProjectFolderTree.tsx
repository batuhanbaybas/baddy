import { useState } from "react";
import { FilePlus, FolderPlus, RefreshCw } from "lucide-react";
import { canMoveInto, joinPath, type EntryKind } from "@/features/workspace/lib/entries";
import { useFileTreeActions } from "@/features/workspace/model/useFileTreeActions";
import { useProjectFileTree } from "@/features/workspace/model/useProjectFileTree";
import { DeleteEntryConfirm } from "@/features/workspace/ui/DeleteEntryConfirm";
import { NewEntryForm } from "@/features/workspace/ui/NewEntryForm";
import type { LocalProject } from "@/shared/types";
import { ActionMenu, Button, Dialog, FileTree } from "@/shared/ui";
import { entryActions, type EntryHandlers } from "./entryActions";

export type ProjectFolderTreeProps = {
  folder: LocalProject;
  currentFilePath: string | null;
  onOpenFile: (path: string) => void;
  onCurrentFileRemoved: () => void;
};

type Pending =
  { type: "create"; kind: EntryKind; parentDir: string } | { type: "delete"; kind: EntryKind; path: string };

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
  const [pending, setPending] = useState<Pending | null>(null);

  const handlers: EntryHandlers = {
    onNewFile: (parentDir) => {
      setPending({ type: "create", kind: "file", parentDir });
    },
    onNewFolder: (parentDir) => {
      setPending({ type: "create", kind: "folder", parentDir });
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

  const parentDirectory = pending?.type === "create" ? directories.get(pending.parentDir) : undefined;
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
      <Dialog
        isOpen={pending !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setPending(null);
        }}
      >
        {pending?.type === "create" && (
          <NewEntryForm
            key={`${pending.kind}:${pending.parentDir}`}
            kind={pending.kind}
            parentName={pending.parentDir === "" ? folder.name : joinPath("", pending.parentDir)}
            siblings={siblings}
            onCreate={(name) => create(pending.kind, pending.parentDir, name)}
          />
        )}
        {pending?.type === "delete" && (
          <DeleteEntryConfirm
            key={pending.path}
            name={pending.path}
            kind={pending.kind}
            onDelete={() => actions.deleteEntry(pending.path)}
            onDone={() => {
              setPending(null);
            }}
          />
        )}
      </Dialog>
    </div>
  );
}
