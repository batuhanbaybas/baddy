import type { ReactNode } from "react";
import { TreeItem, TreeItemContent } from "react-aria-components";
import { cn } from "@/shared/lib";

/** Classes shared by every row of the tree. */
export const rowClassName =
  "group/row flex h-7 cursor-default items-center gap-1.5 rounded-md pr-2 pl-[calc((var(--tree-item-level)-1)*0.875rem+0.25rem)] text-sm text-sidebar-foreground outline-none select-none data-focus-visible:ring-2 data-focus-visible:ring-sidebar-ring data-focus-visible:ring-inset data-hovered:bg-sidebar-accent/60 data-dragging:opacity-50 data-drop-target:bg-sidebar-accent data-drop-target:ring-2 data-drop-target:ring-sidebar-ring data-drop-target:ring-inset [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground";

/** A non-interactive row standing in for a folder's children (loading, error, empty). */
export function PlaceholderItem({ id, icon, text }: { id: string; icon?: ReactNode; text: string }) {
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
