import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/shared/lib";
import { Button } from "@/shared/ui/primitives";

export type TabStripItem = {
  id: string;
  label: string;
  /** Full description shown as a tooltip (e.g. the whole file path). */
  title?: string;
};

export type TabStripProps = {
  /** Accessible name of the tab list, e.g. "Open files". */
  label: string;
  items: readonly TabStripItem[];
  /** The selected item, or `null` when the shown content belongs to none of them. */
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  className?: string;
};

/**
 * A scrollable row of closable tabs, like the editor tabs of VS Code. Its scrollbar never shows (not even
 * on hover); the row still scrolls: the mouse wheel and a trackpad move the tabs sideways.
 * It only picks; the content of the selected tab is rendered by the host. ← → move between tabs, Delete closes the focused one, and a
 * middle click closes a tab.
 */
export function TabStrip({ label, items, selectedId, onSelect, onClose, className }: TabStripProps) {
  const listRef = useRef<HTMLDivElement>(null);

  // Keep the selected tab visible when many are open. Only this row moves (`scrollIntoView` would also
  // scroll every ancestor and shift the whole app).
  useEffect(() => {
    const list = listRef.current;
    const tab = list?.querySelector('[aria-selected="true"]')?.parentElement;
    if (!list || !tab) return;
    const left = tab.offsetLeft - list.offsetLeft;
    if (left < list.scrollLeft) list.scrollLeft = left;
    else if (left + tab.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollLeft = left + tab.offsetWidth - list.clientWidth;
    }
  }, [selectedId]);

  function onKeyDown(event: { key: string; preventDefault: () => void }, index: number) {
    const target = (offset: number) => items[(index + offset + items.length) % items.length];
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      const next = target(event.key === "ArrowRight" ? 1 : -1);
      if (next) onSelect(next.id);
      event.preventDefault();
    } else if (event.key === "Delete") {
      const item = items[index];
      if (item) onClose(item.id);
      event.preventDefault();
    }
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      // The empty space moves the window and a double click zooms it (a tab itself is not the target).
      data-tauri-drag-region
      aria-label={label}
      onWheel={(event) => {
        // A plain mouse wheel only turns vertically; the row scrolls sideways, so the wheel is turned too.
        if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) event.currentTarget.scrollLeft += event.deltaY;
      }}
      className={cn(
        "flex h-12 shrink-0 items-stretch overflow-x-auto border-b bg-muted/40",
        "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      {items.map((item, index) => {
        const selected = item.id === selectedId;
        return (
          <div
            key={item.id}
            title={item.title}
            onAuxClick={(event) => {
              if (event.button === 1) onClose(item.id);
            }}
            className={cn(
              "group/tab flex shrink-0 items-center border-r text-xs",
              selected ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <button
              type="button"
              role="tab"
              aria-selected={selected}
              // Only the selected tab is in the tab order; arrows move between tabs.
              tabIndex={selected || selectedId === null ? 0 : -1}
              onClick={() => {
                onSelect(item.id);
              }}
              onKeyDown={(event) => {
                onKeyDown(event, index);
              }}
              className="h-full max-w-48 px-3 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
            >
              <span className="block truncate">{item.label}</span>
            </button>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={`Close ${item.title ?? item.label}`}
              onPress={() => {
                onClose(item.id);
              }}
              className={cn(
                "mr-1",
                selected ? "opacity-100" : "opacity-0 group-hover/tab:opacity-100 focus-visible:opacity-100",
              )}
            >
              <X aria-hidden />
            </Button>
          </div>
        );
      })}
    </div>
  );
}
