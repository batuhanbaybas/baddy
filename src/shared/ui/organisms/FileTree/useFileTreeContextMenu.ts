import type { MouseEvent } from "react";
import { useContextMenuState } from "@/shared/ui/molecules";
import type { ActionMenuAction } from "@/shared/ui/molecules";
import type { FileTreeDirectory } from "./FileTree";

/** What a right-click landed on: a file, a folder, or the empty area (the project root, path `""`). */
export type FileTreeTarget = { kind: "file" | "folder" | "root"; path: string };

type Options = {
  directories: ReadonlyMap<string, FileTreeDirectory>;
  getActions: ((target: FileTreeTarget) => readonly ActionMenuAction[]) | undefined;
};

function kindOf(directories: ReadonlyMap<string, FileTreeDirectory>, path: string): "file" | "folder" {
  for (const directory of directories.values()) {
    if (directory.status !== "loaded") continue;
    const entry = directory.entries.find((candidate) => candidate.path === path);
    if (entry) return entry.kind === "directory" ? "folder" : "file";
  }
  return "file";
}

/** Right-click on a row (or the empty area) opens a menu for that target at the pointer. */
export function useFileTreeContextMenu({ directories, getActions }: Options) {
  const menu = useContextMenuState<FileTreeTarget>();

  return {
    anchor: menu.anchor,
    isOpen: menu.isOpen,
    id: menu.id,
    actions: menu.target && getActions ? getActions(menu.target) : [],
    close: menu.close,
    onContextMenu: (event: MouseEvent<HTMLElement>) => {
      if (!getActions) return;
      const key = event.target instanceof Element ? event.target.closest("[data-key]")?.getAttribute("data-key") : null;
      // Rows standing in for loading, error or empty folders have no menu of their own.
      const path = key && !key.includes("\u0000") ? key : "";
      menu.openAt(event, path === "" ? { kind: "root", path } : { kind: kindOf(directories, path), path });
    },
  };
}
