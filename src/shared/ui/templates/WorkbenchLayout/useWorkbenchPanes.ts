import { useState } from "react";
import { usePanelRef } from "react-resizable-panels";

/** The workbench's side panes: `primary` on the left, `secondary` on the right. */
export type WorkbenchSide = "primary" | "secondary";

export type WorkbenchPanes = {
  /** Which side panes are collapsed to their rail right now (dragging can collapse them too). */
  collapsed: Readonly<Record<WorkbenchSide, boolean>>;
  /** Collapses an open pane, or opens a collapsed one at its last size. */
  toggle: (side: WorkbenchSide) => void;
  /** Wiring for `WorkbenchLayout`; not meant for callers. */
  refs: Readonly<Record<WorkbenchSide, ReturnType<typeof usePanelRef>>>;
  /** Called by `WorkbenchLayout` when a pane's size changes. */
  sync: (side: WorkbenchSide) => void;
};

/**
 * Controls the collapse state of `WorkbenchLayout`'s side panes, so the shell can bind shortcuts and buttons to
 * them. Pass the result to the layout's `panes` prop. The panes themselves are the truth (their sizes, collapsed
 * ones included, are saved with the layout); `collapsed` follows them.
 */
export function useWorkbenchPanes(): WorkbenchPanes {
  const primary = usePanelRef();
  const secondary = usePanelRef();
  const refs = { primary, secondary };
  const [collapsed, setCollapsed] = useState<Record<WorkbenchSide, boolean>>({ primary: false, secondary: false });

  function sync(side: WorkbenchSide) {
    const isCollapsed = refs[side].current?.isCollapsed() ?? false;
    setCollapsed((current) => (current[side] === isCollapsed ? current : { ...current, [side]: isCollapsed }));
  }

  function toggle(side: WorkbenchSide) {
    const pane = refs[side].current;
    if (pane === null) return;
    if (pane.isCollapsed()) pane.expand();
    else pane.collapse();
  }

  return { collapsed, toggle, refs, sync };
}
