import { useRef } from "react";
import { useDrop } from "react-aria";
import { useDragAndDrop, type DropItem } from "react-aria-components";

/** Drag data type carrying the project-relative path of the dragged entry. */
const ENTRY_TYPE = "application/x-baddy-entry";

/** The entry paths carried by dropped items (anything else dropped is ignored). */
function droppedPaths(items: readonly DropItem[]): Promise<string[]> {
  return Promise.all(
    items.flatMap((item) => (item.kind === "text" && item.types.has(ENTRY_TYPE) ? [item.getText(ENTRY_TYPE)] : [])),
  );
}

type Options = {
  /** Paths of the folders currently known; only these accept a drop. */
  isFolder: (path: string) => boolean;
  /** Whether moving `from` into `toDir` ("" = project root) is allowed; refused targets show no drop highlight. */
  canMove: (from: string, toDir: string) => boolean;
  onMove: (from: string, toDir: string) => void;
};

/**
 * Drag and drop for the tree: drag a file or folder onto a folder row to move it in, or onto the empty
 * area of the tree (`rootDrop`) to move it to the project root. Pointer only: React Aria's keyboard drag
 * is left out, since moving by keyboard has no good target picker in a tree.
 */
export function useFileTreeDragAndDrop({ isFolder, canMove, onMove }: Options) {
  // The entry being dragged: lets a folder refuse a drop before it happens (drop targets only see data types).
  const dragged = useRef<string | null>(null);

  const { dragAndDropHooks } = useDragAndDrop({
    getItems: (keys) => [...keys].map((key) => ({ [ENTRY_TYPE]: String(key) })),
    onDragStart: (event) => {
      dragged.current = [...event.keys].map(String)[0] ?? null;
    },
    onDragEnd: () => {
      dragged.current = null;
    },
    getDropOperation: () => "move",
    shouldAcceptItemDrop: (target, types) => {
      const from = dragged.current;
      const to = String(target.key);
      return types.has(ENTRY_TYPE) && isFolder(to) && (from === null || canMove(from, to));
    },
    onItemDrop: (event) => {
      const to = String(event.target.key);
      void droppedPaths(event.items).then((paths) => {
        for (const from of paths) if (canMove(from, to)) onMove(from, to);
      });
    },
  });

  const rootRef = useRef<HTMLDivElement>(null);
  const { dropProps, isDropTarget } = useDrop({
    ref: rootRef,
    getDropOperation: (types) =>
      types.has(ENTRY_TYPE) && (dragged.current === null || canMove(dragged.current, "")) ? "move" : "cancel",
    onDrop: (event) => {
      void droppedPaths(event.items).then((paths) => {
        for (const from of paths) if (canMove(from, "")) onMove(from, "");
      });
    },
  });

  return { dragAndDropHooks, rootRef, rootDropProps: dropProps, isRootDropTarget: isDropTarget };
}
