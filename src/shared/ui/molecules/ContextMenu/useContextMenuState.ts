import { useState, type MouseEvent } from "react";

type Open<T> = { x: number; y: number; target: T; shown: boolean; id: number };

/**
 * The state behind a `ContextMenu`: where the pointer was, what was right-clicked (`target`) and the one-frame
 * delay before the menu shows (see `ContextMenu`). Spread the result onto `<ContextMenu key={id} … />`.
 */
export function useContextMenuState<T>() {
  const [open, setOpen] = useState<Open<T> | null>(null);

  return {
    anchor: { x: open?.x ?? 0, y: open?.y ?? 0 },
    isOpen: open?.shown ?? false,
    /** Changes with every right-click: the menu is mounted fresh each time, so it never keeps an old position. */
    id: open?.id ?? 0,
    target: open?.target ?? null,
    close: () => {
      setOpen(null);
    },
    /** Replaces the web view's own menu and opens ours for `target` at the pointer. */
    openAt: (event: MouseEvent<HTMLElement>, target: T) => {
      event.preventDefault();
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
