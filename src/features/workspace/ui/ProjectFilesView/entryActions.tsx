import { Copy, FilePlus, FolderPlus, Pencil, Trash2 } from "lucide-react";
import type { FileTreeTarget } from "@/shared/ui";
import type { ActionMenuAction } from "@/shared/ui";

export type EntryHandlers = {
  onNewFile: (parentDir: string) => void;
  onNewFolder: (parentDir: string) => void;
  onRename: (path: string, kind: "file" | "folder") => void;
  onDuplicate: (path: string, kind: "file" | "folder") => void;
  onDelete: (path: string, kind: "file" | "folder") => void;
};

/** The menu for a file, a folder or the empty area; the same list serves right-click and the "…" button. */
export function entryActions(target: FileTreeTarget, handlers: EntryHandlers): ActionMenuAction[] {
  const inside = target.kind === "root" ? "New file" : "New file here";
  const insideFolder = target.kind === "root" ? "New folder" : "New folder here";
  const create: ActionMenuAction[] =
    target.kind === "file"
      ? []
      : [
          {
            id: "file",
            label: inside,
            icon: <FilePlus aria-hidden />,
            onAction: () => {
              handlers.onNewFile(target.path);
            },
          },
          {
            id: "folder",
            label: insideFolder,
            icon: <FolderPlus aria-hidden />,
            onAction: () => {
              handlers.onNewFolder(target.path);
            },
          },
        ];
  if (target.kind === "root") return create;
  const kind = target.kind;
  return [
    ...create,
    {
      id: "rename",
      label: "Rename",
      icon: <Pencil aria-hidden />,
      onAction: () => {
        handlers.onRename(target.path, kind);
      },
    },
    {
      id: "duplicate",
      label: "Duplicate",
      icon: <Copy aria-hidden />,
      onAction: () => {
        handlers.onDuplicate(target.path, kind);
      },
    },
    {
      id: "delete",
      label: "Delete",
      icon: <Trash2 aria-hidden />,
      variant: "destructive",
      onAction: () => {
        handlers.onDelete(target.path, kind);
      },
    },
  ];
}
