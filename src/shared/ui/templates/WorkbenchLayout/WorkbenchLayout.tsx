import type { ReactNode } from "react";
import { useDefaultLayout } from "react-resizable-panels";
import { cn } from "@/shared/lib";
import { CompactNavProvider } from "@/shared/ui/organisms/NavMenu";
import { TitleBar } from "@/shared/ui/organisms/TitleBar";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/shared/ui/primitives";
import { spanToPercent } from "../Grid";
import type { WorkbenchPanes } from "./useWorkbenchPanes";

export type WorkbenchLayoutProps = {
  /** Left pane (3/12 by default), e.g. the workspace list. */
  primarySidebar: ReactNode;
  /** What the left pane holds, in words ("workspaces"); names its resize handle. */
  primarySidebarName: string;
  /** Center pane (6/12 by default) — usually a router `<Outlet />`, so it changes per route. */
  main: ReactNode;
  /** Pinned under the center content and kept mounted while `main` changes (e.g. the agent input). */
  mainFooter?: ReactNode;
  /** The footer takes the whole center pane and `main` is hidden (but stays mounted, so nothing in it is lost). */
  mainFooterFills?: boolean;
  /** Right pane (3/12 by default), e.g. the changed-files list. */
  secondarySidebar: ReactNode;
  /** What the right pane holds, in words ("changed files"). */
  secondarySidebarName: string;
  /** Docked under all three columns, at the bottom of the window (e.g. the terminal); keeps its own height. */
  bottomPanel?: ReactNode;
  /** Collapse state of the side panes, from `useWorkbenchPanes()`. */
  panes: WorkbenchPanes;
  /** In the center's title row, e.g. the tabs of the open files. */
  mainTitle?: ReactNode;
  /** At the right of the center's title row, before `secondaryToggle`: always in sight (e.g. the current branch). */
  mainActions?: ReactNode;
  /** Button that shows or hides the left pane; sits at the top of the left pane, or after the window buttons when it is hidden. */
  primaryToggle?: ReactNode;
  /** Button that shows or hides the right pane; sits at the top right of the center, next to the right pane. */
  secondaryToggle?: ReactNode;
  /** Key the user's pane sizes are saved under (localStorage), so they survive reloads. */
  layoutId?: string;
};

// Pane sizes are expressed in grid columns so the workbench keeps the 12-column proportions.
const SIDEBAR_SIZE = spanToPercent(3);
const SIDEBAR_MAX_SIZE = spanToPercent(5);
const SIDEBAR_MIN_SIZE = "180px";
// The left pane collapses to a rail of menu icons, wide enough for the three macOS window buttons (18px in, about 53px wide) with the same room on the right; the right
// pane disappears entirely. The toggle buttons and shortcuts bring them back.
const PRIMARY_COLLAPSED_SIZE = "88px";
const SECONDARY_COLLAPSED_SIZE = "0px";
const MAIN_SIZE = spanToPercent(6);
const MAIN_MIN_SIZE = spanToPercent(4);

/**
 * VS Code–style three-pane workbench: 3 | 6 | 3 columns by default; both sidebars can be resized
 * by dragging (or focusing and using the arrow keys on) the separators, and collapsed by dragging
 * them past their minimum or through `panes.toggle`; the left pane collapses to a rail of menu icons, the right one is hidden completely. Layout only — every pane's content comes in through the slots.
 */
export function WorkbenchLayout({
  primarySidebar,
  primarySidebarName,
  main,
  mainFooter,
  mainFooterFills = false,
  secondarySidebar,
  secondarySidebarName,
  bottomPanel,
  panes,
  mainTitle,
  mainActions,
  primaryToggle,
  secondaryToggle,
  layoutId = "workbench-2",
}: WorkbenchLayoutProps) {
  const { defaultLayout, onLayoutChanged } = useDefaultLayout({ id: layoutId });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1">
        <ResizablePanelGroup
          id={layoutId}
          orientation="horizontal"
          defaultLayout={defaultLayout}
          onLayoutChanged={onLayoutChanged}
        >
          <ResizablePanel
            id="primary-sidebar"
            panelRef={panes.refs.primary}
            defaultSize={SIDEBAR_SIZE}
            minSize={SIDEBAR_MIN_SIZE}
            maxSize={SIDEBAR_MAX_SIZE}
            collapsible
            collapsedSize={PRIMARY_COLLAPSED_SIZE}
            onResize={() => {
              panes.sync("primary");
            }}
          >
            <CompactNavProvider compact={panes.collapsed.primary}>
              <div className="flex h-full min-h-0 flex-col bg-sidebar">
                <TitleBar bordered leadingInset start={panes.collapsed.primary ? undefined : primaryToggle} />
                <div className="min-h-0 flex-1">{primarySidebar}</div>
              </div>
            </CompactNavProvider>
          </ResizablePanel>
          <ResizableHandle aria-label={`Resize ${primarySidebarName} pane`} />
          <ResizablePanel id="main" defaultSize={MAIN_SIZE} minSize={MAIN_MIN_SIZE}>
            <div className="flex h-full flex-col">
              {/* While the left pane is a rail its button moves here (the rail covers the window buttons). */}
              <TitleBar
                bordered
                start={panes.collapsed.primary ? primaryToggle : undefined}
                end={
                  mainActions || secondaryToggle ? (
                    <>
                      {mainActions}
                      {secondaryToggle}
                    </>
                  ) : undefined
                }
              >
                {mainTitle}
              </TitleBar>
              <div className={cn("min-h-0 flex-1", mainFooterFills && "hidden")}>{main}</div>
              {mainFooter && (
                <div className={cn("px-3 pb-3", mainFooterFills ? "flex min-h-0 flex-1 flex-col" : "shrink-0")}>
                  {mainFooter}
                </div>
              )}
            </div>
          </ResizablePanel>
          <ResizableHandle aria-label={`Resize ${secondarySidebarName} pane`} />
          <ResizablePanel
            id="secondary-sidebar"
            panelRef={panes.refs.secondary}
            defaultSize={SIDEBAR_SIZE}
            minSize={SIDEBAR_MIN_SIZE}
            maxSize={SIDEBAR_MAX_SIZE}
            collapsible
            collapsedSize={SECONDARY_COLLAPSED_SIZE}
            onResize={() => {
              panes.sync("secondary");
            }}
          >
            <div className="flex h-full min-h-0 flex-col bg-sidebar">
              <div className="min-h-0 flex-1">{secondarySidebar}</div>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
      {bottomPanel}
    </div>
  );
}
