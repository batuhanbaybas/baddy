import { useState, type MouseEvent } from "react";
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
  const [open, setOpen] = useState<{ x: number; y: number; target: FileTreeTarget; shown: boolean; id: number } | null>(
    null,
  );

  return {
    anchor: { x: open?.x ?? 0, y: open?.y ?? 0 },
    isOpen: open?.shown ?? false,
    /** Changes with every right-click: the menu is mounted fresh each time, so it never keeps an old position. */
    id: open?.id ?? 0,
    actions: open && getActions ? getActions(open.target) : [],
    close: () => {
      setOpen(null);
    },
    onContextMenu: (event: MouseEvent<HTMLElement>) => {
      if (!getActions) return;
      event.preventDefault();
      const key = event.target instanceof Element ? event.target.closest("[data-key]")?.getAttribute("data-key") : null;
      // Rows standing in for loading, error or empty folders have no menu of their own.
      const path = key && !key.includes("\u0000") ? key : "";
      const target: FileTreeTarget = path === "" ? { kind: "root", path } : { kind: kindOf(directories, path), path };
      // Anchor first, open on the next frame (see `ContextMenu`).
      setOpen((current) => ({
        x: event.clientX,
        y: event.clientY,
        target,
        shown: false,
        id: (current?.id ?? 0) + 1,
      }));
      requestAnimationFrame(() => {
        setOpen((current) => (current ? { ...current, shown: true } : null));
      });
    },
  };
}
