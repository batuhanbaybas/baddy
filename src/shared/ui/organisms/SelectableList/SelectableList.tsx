import type { ReactNode } from "react";
import { GridList, GridListItem } from "react-aria-components";
import { cn } from "@/shared/lib";
import { ContextMenu, useContextMenuState, type ActionMenuAction } from "@/shared/ui/molecules";

export type SelectableListItem = {
  id: string;
  label: string;
  /** Muted text after the label (e.g. a file's folder); truncated first when space runs out. */
  detail?: string | undefined;
};

export type SelectableListProps<T extends SelectableListItem> = {
  /** Accessible name of the list. */
  label: string;
  items: readonly T[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Leading icon for every row. */
  icon?: ReactNode;
  /** Leading icon per row; wins over `icon`. */
  renderIcon?: (item: T) => ReactNode;
  /** Always-visible content at the end of a row (e.g. line counts). */
  renderEnd?: (item: T) => ReactNode;
  /**
   * Controls at the end of a row (e.g. an `ActionMenu`). They show on hover / keyboard focus and stay
   * reachable with the arrow keys, because the list is a grid.
   */
  renderActions?: (item: T) => ReactNode;
  /** Right-click menu for a row (the same actions as `renderActions`); the web view's own menu is replaced. */
  contextActions?: (item: T) => readonly ActionMenuAction[];
  className?: string;
};

/**
 * A single-selection list of rows for sidebars (workspaces, later changed files):
 * arrow keys move, Enter/click selects, the selected row is highlighted.
 */
export function SelectableList<T extends SelectableListItem>({
  label,
  items,
  selectedId,
  onSelect,
  icon,
  renderIcon,
  renderEnd,
  renderActions,
  contextActions,
  className,
}: SelectableListProps<T>) {
  const menu = useContextMenuState<T>();
  return (
    <>
      <GridList
        aria-label={label}
        items={items}
        selectionMode="single"
        selectionBehavior="replace"
        disallowEmptySelection
        selectedKeys={selectedId === null ? [] : [selectedId]}
        onSelectionChange={(keys) => {
          if (keys === "all") return;
          const [first] = keys;
          if (typeof first === "string") onSelect(first);
        }}
        onContextMenu={(event) => {
          if (!contextActions) return;
          const key =
            event.target instanceof Element ? event.target.closest("[data-key]")?.getAttribute("data-key") : null;
          const item = items.find((candidate) => candidate.id === key);
          if (item) menu.openAt(event, item);
        }}
        className={cn("flex flex-col gap-0.5 p-2 outline-none", className)}
      >
        {(item) => (
          <GridListItem
            id={item.id}
            textValue={item.label}
            className="group/row flex h-8 cursor-default items-center gap-2 rounded-md pr-1 pl-2 text-sm text-sidebar-foreground outline-none select-none data-focus-visible:ring-2 data-focus-visible:ring-sidebar-ring data-hovered:bg-sidebar-accent/60 data-selected:bg-sidebar-accent data-selected:font-medium data-selected:text-sidebar-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"
          >
            {renderIcon ? renderIcon(item) : icon}
            <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
              <span className="min-w-0 truncate">{item.label}</span>
              {item.detail && (
                <span className="min-w-0 shrink-[100] truncate text-xs font-normal text-muted-foreground">
                  {item.detail}
                </span>
              )}
            </span>
            {renderEnd && <span className="flex shrink-0 items-center">{renderEnd(item)}</span>}
            {renderActions && (
              <span className="flex shrink-0 items-center opacity-0 group-data-hovered/row:opacity-100 group-data-focus-visible-within/row:opacity-100 group-data-focus-visible/row:opacity-100 has-aria-expanded:opacity-100">
                {renderActions(item)}
              </span>
            )}
          </GridListItem>
        )}
      </GridList>
      {contextActions && (
        <ContextMenu
          key={menu.id}
          anchor={menu.anchor}
          isOpen={menu.isOpen}
          actions={menu.target ? contextActions(menu.target) : []}
          onClose={menu.close}
        />
      )}
    </>
  );
}
