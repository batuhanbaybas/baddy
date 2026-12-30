import type { ReactNode } from "react";
import { ChevronRight, File, Folder, FolderOpen } from "lucide-react";
import { Button, TreeItemContent } from "react-aria-components";
import type { DirectoryEntry } from "@/shared/types";
import { cn } from "@/shared/lib";

export type EntryContentProps = {
  entry: DirectoryEntry;
  /** The folder around it is already ignored by git, so the label is not repeated. */
  isInsideIgnored: boolean;
  renderFolderActions?: ((folderPath: string) => ReactNode) | undefined;
};

/** What a file or folder row shows: chevron, icon, name, the "not in git" label and the folder actions. */
export function EntryContent({ entry, isInsideIgnored, renderFolderActions }: EntryContentProps) {
  const isDirectory = entry.kind === "directory";
  return (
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
          <span className={cn("min-w-0 flex-1 truncate", entry.ignored && "italic")}>{entry.name}</span>
          {/* Labelled once, where the ignored part starts; everything below it is only dimmed. */}
          {entry.ignored && !isInsideIgnored && (
            <span
              title="Ignored by git: it is not committed or pushed"
              className="shrink-0 rounded-sm border px-1 text-[10px] leading-4 text-muted-foreground"
            >
              not in git
            </span>
          )}
          {isDirectory && renderFolderActions && (
            <span className="flex shrink-0 items-center opacity-0 group-data-hovered/row:opacity-100 group-data-focus-visible-within/row:opacity-100 has-aria-expanded:opacity-100">
              {renderFolderActions(entry.path)}
            </span>
          )}
        </>
      )}
    </TreeItemContent>
  );
}
