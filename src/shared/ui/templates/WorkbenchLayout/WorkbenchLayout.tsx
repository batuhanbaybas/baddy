import type { ReactNode } from "react";
import { PanelLeftOpen, PanelRightOpen } from "lucide-react";
import { useDefaultLayout } from "react-resizable-panels";
import { Button, ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/shared/ui/primitives";
import { spanToPercent } from "../Grid";
import type { WorkbenchPanes, WorkbenchSide } from "./useWorkbenchPanes";

export type WorkbenchLayoutProps = {
  /** Left pane (3/12 by default), e.g. the workspace list. */
  primarySidebar: ReactNode;
  /** What the left pane holds, in words ("workspaces"); names its collapsed rail's button. */
  primarySidebarName: string;
  /** Center pane (6/12 by default) — usually a router `<Outlet />`, so it changes per route. */
  main: ReactNode;
  /** Pinned under the center content and kept mounted while `main` changes (e.g. the agent input). */
  mainFooter?: ReactNode;
  /** Right pane (3/12 by default), e.g. the changed-files list. */
  secondarySidebar: ReactNode;
  /** What the right pane holds, in words ("changed files"). */
  secondarySidebarName: string;
  /** Collapse state of the side panes, from `useWorkbenchPanes()`. */
  panes: WorkbenchPanes;
  /** `aria-keyshortcuts` of the shortcut that toggles each side pane. */
  keyShortcuts?: Partial<Record<WorkbenchSide, string>>;
  /** Key the user's pane sizes are saved under (localStorage), so they survive reloads. */
  layoutId?: string;
};

// Pane sizes are expressed in grid columns so the workbench keeps the 12-column proportions.
const SIDEBAR_SIZE = spanToPercent(3);
const SIDEBAR_MAX_SIZE = spanToPercent(5);
const SIDEBAR_MIN_SIZE = "180px";
// A collapsed side pane stays as a thin rail holding the button that opens it again.
const SIDEBAR_RAIL_SIZE = "40px";
const MAIN_SIZE = spanToPercent(6);
const MAIN_MIN_SIZE = spanToPercent(4);

type RailProps = { label: string; icon: ReactNode; keyShortcuts: string | undefined; onOpen: () => void };

function Rail({ label, icon, keyShortcuts, onOpen }: RailProps) {
  return (
    <div className="flex h-full flex-col items-center bg-sidebar py-2">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={label}
        {...(keyShortcuts === undefined ? {} : { "aria-keyshortcuts": keyShortcuts })}
        onPress={onOpen}
      >
        {icon}
      </Button>
    </div>
  );
}

/**
 * VS Code–style three-pane workbench: 3 | 6 | 3 columns by default; both sidebars can be resized
 * by dragging (or focusing and using the arrow keys on) the separators, and collapsed to a rail by dragging
 * them past their minimum or through `panes.toggle`. Layout only — every pane's content comes in through the slots.
 */
export function WorkbenchLayout({
  primarySidebar,
  primarySidebarName,
  main,
  mainFooter,
  secondarySidebar,
  secondarySidebarName,
  panes,
  keyShortcuts,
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
        panelRef={panes.refs.primary}
        defaultSize={SIDEBAR_SIZE}
        minSize={SIDEBAR_MIN_SIZE}
        maxSize={SIDEBAR_MAX_SIZE}
        collapsible
        collapsedSize={SIDEBAR_RAIL_SIZE}
        onResize={() => {
          panes.sync("primary");
        }}
      >
        {panes.collapsed.primary ? (
          <Rail
            label={`Show ${primarySidebarName}`}
            icon={<PanelLeftOpen aria-hidden />}
            keyShortcuts={keyShortcuts?.primary}
            onOpen={() => {
              panes.toggle("primary");
            }}
          />
        ) : (
          primarySidebar
        )}
      </ResizablePanel>
      <ResizableHandle aria-label={`Resize ${primarySidebarName} pane`} />
      <ResizablePanel id="main" defaultSize={MAIN_SIZE} minSize={MAIN_MIN_SIZE}>
        <div className="flex h-full flex-col">
          <div className="min-h-0 flex-1">{main}</div>
          {mainFooter && <div className="shrink-0 px-3 pb-3">{mainFooter}</div>}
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
        collapsedSize={SIDEBAR_RAIL_SIZE}
        onResize={() => {
          panes.sync("secondary");
        }}
      >
        {panes.collapsed.secondary ? (
          <Rail
            label={`Show ${secondarySidebarName}`}
            icon={<PanelRightOpen aria-hidden />}
            keyShortcuts={keyShortcuts?.secondary}
            onOpen={() => {
              panes.toggle("secondary");
            }}
          />
        ) : (
          secondarySidebar
        )}
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
