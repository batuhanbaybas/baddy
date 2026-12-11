import { useEffect } from "react";
import { RotateCcw, X } from "lucide-react";
import { clampTerminalHeight } from "@/features/terminal/lib/height";
import { useTerminalStore } from "@/features/terminal/model/store";
import { TerminalView } from "@/features/terminal/ui/TerminalView";
import { Button, IconTooltip } from "@/shared/ui";

export type TerminalWorkspace = { id: string; path: string };

export type TerminalPanelProps = {
  /** Every workspace that has a folder; a terminal of a removed workspace is stopped. */
  workspaces: readonly TerminalWorkspace[];
  activeWorkspaceId: string | null;
};

/**
 * The terminal docked at the bottom of the window, under all three columns: the user's own shell, started in the active workspace's folder. Each workspace keeps
 * its own shell alive while the panel is hidden or another workspace is shown, so a running server is not lost.
 */
export function TerminalPanel({ workspaces, activeWorkspaceId }: TerminalPanelProps) {
  const visible = useTerminalStore((state) => state.visible);
  const height = useTerminalStore((state) => state.height);
  const started = useTerminalStore((state) => state.started);
  const ended = useTerminalStore((state) => state.ended);
  const { hide, restart, setHeight, forget } = useTerminalStore.getState();
  // A workspace that no longer exists takes its shell with it: shells outlive the screen, not the workspace.
  useEffect(() => {
    for (const id of started) {
      if (!workspaces.some((workspace) => workspace.id === id)) forget(id);
    }
  }, [started, workspaces, forget]);
  const running = workspaces.filter((workspace) => started.includes(workspace.id));
  if (running.length === 0) return null;
  const isEnded = activeWorkspaceId !== null && ended.includes(activeWorkspaceId);

  function resizeBy(delta: number) {
    setHeight(clampTerminalHeight(height + delta, window.innerHeight));
  }

  return (
    <section
      aria-label="Terminal"
      hidden={!visible}
      style={{ height }}
      className="relative flex shrink-0 flex-col border-t bg-card"
    >
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="Resize the terminal"
        aria-valuenow={height}
        tabIndex={0}
        className="absolute inset-x-0 -top-1 z-10 h-2 cursor-row-resize outline-none hover:bg-ring/40 focus-visible:bg-ring/60"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            const top = event.currentTarget.parentElement?.getBoundingClientRect().top ?? event.clientY;
            resizeBy(top - event.clientY);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowUp") resizeBy(24);
          if (event.key === "ArrowDown") resizeBy(-24);
        }}
      />
      <div className="flex h-8 shrink-0 items-center gap-1 border-b pr-1 pl-3 text-xs">
        <span className="font-medium">Terminal</span>
        {isEnded && <span className="text-muted-foreground">· ended</span>}
        <span className="flex-1" />
        {activeWorkspaceId !== null && (
          <IconTooltip label="Restart the shell">
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Restart the shell"
              onPress={() => {
                restart(activeWorkspaceId);
              }}
            >
              <RotateCcw aria-hidden />
            </Button>
          </IconTooltip>
        )}
        <IconTooltip label="Hide the terminal" shortcut="Ctrl-`">
          <Button variant="ghost" size="icon-xs" aria-label="Hide the terminal" onPress={hide}>
            <X aria-hidden />
          </Button>
        </IconTooltip>
      </div>
      <div className="relative min-h-0 flex-1">
        {running.map((workspace) => (
          <TerminalView
            key={workspace.id}
            workspaceId={workspace.id}
            projectPath={workspace.path}
            active={visible && workspace.id === activeWorkspaceId}
          />
        ))}
      </div>
    </section>
  );
}
