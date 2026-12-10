import type { ReactNode } from "react";
import { ChevronRight, File, Folder, FolderOpen, LoaderCircle, TriangleAlert } from "lucide-react";
import { Button, Tree, TreeItem, TreeItemContent } from "react-aria-components";
import type { DirectoryEntry } from "@/shared/types";
import { cn } from "@/shared/lib";
import { ContextMenu, type ActionMenuAction } from "@/shared/ui/molecules";
import { PlaceholderItem, rowClassName } from "./PlaceholderItem";
import { useFileTreeContextMenu, type FileTreeTarget } from "./useFileTreeContextMenu";
import { useFileTreeDragAndDrop } from "./useFileTreeDragAndDrop";

/** A folder's children as far as they are known: being read, read, or failed to read. */
export type FileTreeDirectory =
  | { status: "loading" }
  | { status: "loaded"; entries: readonly DirectoryEntry[] }
  | { status: "error"; message: string };

export type FileTreeProps = {
  /** Accessible name of the tree, e.g. "Files in baddy". */
  label: string;
  /** Known folders by path; `""` is the root. A missing folder renders as loading. */
  directories: ReadonlyMap<string, FileTreeDirectory>;
  expandedPaths: ReadonlySet<string>;
  /** Called with the new set of open folders; load the newly opened ones here. */
  onExpandedChange: (paths: Set<string>) => void;
  /** The file shown in the editor, highlighted in the tree. */
  currentPath?: string | null | undefined;
  onOpenFile: (path: string) => void;
  /** Called when the user drops `from` onto a folder (`toDir`, `""` for the project root). Omit to turn dragging off. */
  onMove?: ((from: string, toDir: string) => void) | undefined;
  /** Whether `from` may be moved into `toDir`; drops that would change nothing are refused while dragging. */
  canMove?: ((from: string, toDir: string) => boolean) | undefined;
  /** Controls shown at the end of a folder row on hover (e.g. an `ActionMenu` with "New file"). */
  renderFolderActions?: ((folderPath: string) => ReactNode) | undefined;
  /** The right-click menu for a file, a folder or the empty area; omit to leave right-click alone. */
  contextActions?: ((target: FileTreeTarget) => readonly ActionMenuAction[]) | undefined;
};

/**
 * A lazily loaded folder tree (VS Code–style explorer): folders open with a click, the chevron or the
 * arrow keys; files open with a click or Enter. Data and loading stay with the caller.
 */
export function FileTree({
  label,
  directories,
  expandedPaths,
  onExpandedChange,
  currentPath,
  onOpenFile,
  onMove,
  canMove,
  renderFolderActions,
  contextActions,
}: FileTreeProps) {
  const contextMenu = useFileTreeContextMenu({ directories, getActions: contextActions });
  const { dragAndDropHooks, rootRef, rootDropProps, isRootDropTarget } = useFileTreeDragAndDrop({
    isFolder: (path) => isFolderPath(directories, path),
    canMove: (from, toDir) => canMove?.(from, toDir) ?? true,
    onMove: (from, toDir) => {
      onMove?.(from, toDir);
    },
  });

  function renderChildren(directoryPath: string): ReactNode {
    const directory = directories.get(directoryPath) ?? { status: "loading" };
    if (directory.status === "loading") {
      return (
        <PlaceholderItem
          key="loading"
          id={`${directoryPath}\u0000loading`}
          icon={<LoaderCircle className="animate-spin" aria-hidden />}
          text="Loading…"
        />
      );
    }
    if (directory.status === "error") {
      return (
        <PlaceholderItem
          key="error"
          id={`${directoryPath}\u0000error`}
          icon={<TriangleAlert aria-hidden />}
          text={directory.message}
        />
      );
    }
    if (directory.entries.length === 0) {
      return <PlaceholderItem key="empty" id={`${directoryPath}\u0000empty`} text="Empty folder" />;
    }
    return directory.entries.map((entry) => {
      const isDirectory = entry.kind === "directory";
      const isCurrent = entry.path === currentPath;
      return (
        <TreeItem
          key={entry.path}
          id={entry.path}
          textValue={entry.name}
          hasChildItems={isDirectory}
          // Folders toggle on press by themselves (React Aria, no selection mode); only files have an action.
          {...(isDirectory
            ? {}
            : {
                onAction: () => {
                  onOpenFile(entry.path);
                },
              })}
          {...(isCurrent ? { "aria-current": "page" as const } : {})}
          className={cn(rowClassName, isCurrent && "bg-sidebar-accent font-medium text-sidebar-accent-foreground")}
        >
          <TreeItemContent>
            {({ isExpanded }) => (
              <>
                {isDirectory ? (
                  <Button slot="chevron" className="flex size-4 items-center justify-center rounded-sm outline-none">
                    <ChevronRight aria-hidden className={cn("transition-transform", isExpanded && "rotate-90")} />
                  </Button>
                ) : (
                  <span aria-hidden className="size-4 shrink-0" />
                )}
                {isDirectory ? isExpanded ? <FolderOpen aria-hidden /> : <Folder aria-hidden /> : <File aria-hidden />}
                <span className="min-w-0 flex-1 truncate">{entry.name}</span>
                {isDirectory && renderFolderActions && (
                  <span className="flex shrink-0 items-center opacity-0 group-data-hovered/row:opacity-100 group-data-focus-visible-within/row:opacity-100 has-aria-expanded:opacity-100">
                    {renderFolderActions(entry.path)}
                  </span>
                )}
              </>
            )}
          </TreeItemContent>
          {isDirectory && renderChildren(entry.path)}
        </TreeItem>
      );
    });
  }

  return (
    // The area around the rows is the project root as a drop target.
    <div
      ref={rootRef}
      onContextMenu={contextMenu.onContextMenu}
      {...(onMove ? rootDropProps : {})}
      className={cn(
        "min-h-40 rounded-md",
        isRootDropTarget && "bg-sidebar-accent/40 ring-2 ring-sidebar-ring ring-inset",
      )}
    >
      <Tree
        aria-label={label}
        expandedKeys={expandedPaths}
        onExpandedChange={(keys) => {
          onExpandedChange(new Set([...keys].filter((key) => typeof key === "string")));
        }}
        {...(onMove ? { dragAndDropHooks } : {})}
        className="flex flex-col gap-px p-2 outline-none"
      >
        {renderChildren("")}
      </Tree>
      <ContextMenu
        key={contextMenu.id}
        anchor={contextMenu.anchor}
        isOpen={contextMenu.isOpen}
        actions={contextMenu.actions}
        onClose={contextMenu.close}
      />
    </div>
  );
}

/** Whether `path` is the root or a folder listed in any directory read so far (closed folders are not read). */
function isFolderPath(directories: ReadonlyMap<string, FileTreeDirectory>, path: string): boolean {
  if (path === "") return true;
  return [...directories.values()].some(
    (directory) =>
      directory.status === "loaded" &&
      directory.entries.some((entry) => entry.kind === "directory" && entry.path === path),
  );
}
