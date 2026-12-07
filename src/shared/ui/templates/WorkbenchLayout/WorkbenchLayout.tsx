import type { ReactNode } from "react";
import { useDefaultLayout } from "react-resizable-panels";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/shared/ui/primitives";
import { spanToPercent } from "../Grid";

export type WorkbenchLayoutProps = {
  /** Left pane (3/12 by default), e.g. the workspace list. */
  primarySidebar: ReactNode;
  /** Center pane (6/12 by default) — usually a router `<Outlet />`, so it changes per route. */
  main: ReactNode;
  /** Pinned under the center content and kept mounted while `main` changes (e.g. the agent input). */
  mainFooter?: ReactNode;
  /** Right pane (3/12 by default), e.g. the changed-files list. */
  secondarySidebar: ReactNode;
  /** Key the user's pane sizes are saved under (localStorage), so they survive reloads. */
  layoutId?: string;
};

// Pane sizes are expressed in grid columns so the workbench keeps the 12-column proportions.
const SIDEBAR_SIZE = spanToPercent(3);
const SIDEBAR_MAX_SIZE = spanToPercent(5);
const SIDEBAR_MIN_SIZE = "180px";
const MAIN_SIZE = spanToPercent(6);
const MAIN_MIN_SIZE = spanToPercent(4);

/**
 * VS Code–style three-pane workbench: 3 | 6 | 3 columns by default; both sidebars can be resized
 * by dragging (or focusing and using the arrow keys on) the separators. Layout only — every pane's
 * content comes in through the slots.
 */
export function WorkbenchLayout({
  primarySidebar,
  main,
  mainFooter,
  secondarySidebar,
  layoutId = "workbench",
}: WorkbenchLayoutProps) {
  const { defaultLayout, onLayoutChanged } = useDefaultLayout({ id: layoutId });

  return (
    <ResizablePanelGroup
      id={layoutId}
      orientation="horizontal"
      defaultLayout={defaultLayout}
      onLayoutChanged={onLayoutChanged}
    >
      <ResizablePanel
        id="primary-sidebar"
        defaultSize={SIDEBAR_SIZE}
        minSize={SIDEBAR_MIN_SIZE}
        maxSize={SIDEBAR_MAX_SIZE}
      >
        {primarySidebar}
      </ResizablePanel>
      <ResizableHandle aria-label="Resize workspaces pane" />
      <ResizablePanel id="main" defaultSize={MAIN_SIZE} minSize={MAIN_MIN_SIZE}>
        <div className="flex h-full flex-col">
          <div className="min-h-0 flex-1">{main}</div>
          {mainFooter && <div className="shrink-0 px-3 pb-3">{mainFooter}</div>}
        </div>
      </ResizablePanel>
      <ResizableHandle aria-label="Resize changed files pane" />
      <ResizablePanel
        id="secondary-sidebar"
        defaultSize={SIDEBAR_SIZE}
        minSize={SIDEBAR_MIN_SIZE}
        maxSize={SIDEBAR_MAX_SIZE}
      >
        {secondarySidebar}
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
