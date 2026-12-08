import type { ReactNode } from "react";
import { ChevronRight, File, Folder, FolderOpen, LoaderCircle, TriangleAlert } from "lucide-react";
import { Button, Tree, TreeItem, TreeItemContent } from "react-aria-components";
import type { DirectoryEntry } from "@/shared/types";
import { cn } from "@/shared/lib";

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
};

const rowClassName =
  "group/row flex h-7 cursor-default items-center gap-1.5 rounded-md pr-2 pl-[calc((var(--tree-item-level)-1)*0.875rem+0.25rem)] text-sm text-sidebar-foreground outline-none select-none data-focus-visible:ring-2 data-focus-visible:ring-sidebar-ring data-focus-visible:ring-inset data-hovered:bg-sidebar-accent/60 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground";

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
}: FileTreeProps) {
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
              </>
            )}
          </TreeItemContent>
          {isDirectory && renderChildren(entry.path)}
        </TreeItem>
      );
    });
  }

  return (
    <Tree
      aria-label={label}
      expandedKeys={expandedPaths}
      onExpandedChange={(keys) => {
        onExpandedChange(new Set([...keys].filter((key) => typeof key === "string")));
      }}
      className="flex flex-col gap-px p-2 outline-none"
    >
      {renderChildren("")}
    </Tree>
  );
}

/** A non-interactive row standing in for a folder's children (loading, error, empty). */
function PlaceholderItem({ id, icon, text }: { id: string; icon?: ReactNode; text: string }) {
  return (
    <TreeItem id={id} textValue={text} isDisabled className={cn(rowClassName, "text-muted-foreground")}>
      <TreeItemContent>
        <span aria-hidden className="size-4 shrink-0" />
        {icon}
        <span className="min-w-0 flex-1 truncate">{text}</span>
      </TreeItemContent>
    </TreeItem>
  );
}
