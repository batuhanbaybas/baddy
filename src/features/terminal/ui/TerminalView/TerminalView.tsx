import { useEffect, useRef } from "react";
import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
import { detachTerminal, openTerminal, resizeTerminal, writeTerminal } from "@/features/terminal/api/terminal";
import { useTerminalStore } from "@/features/terminal/model/store";
import { terminalTheme } from "./xtermTheme";

export type TerminalViewProps = {
  /** The workspace the shell belongs to. */
  workspaceId: string;
  /** The folder the shell starts in. */
  projectPath: string;
  /** Whether this is the terminal on screen (the others stay alive, hidden). */
  active: boolean;
};

/** One xterm.js screen wired to its shell: keystrokes go in, output comes out, the size follows the panel. */
export function TerminalView({ workspaceId, projectPath, active }: TerminalViewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const restarts = useTerminalStore((state) => state.restarts[workspaceId] ?? 0);
  const setEnded = useTerminalStore((state) => state.setEnded);

  useEffect(() => {
    const host = hostRef.current;
    if (host === null) return;
    let stopped = false;
    const terminal = new Terminal({
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
      fontSize: 13,
      cursorBlink: true,
      scrollback: 5000,
      theme: terminalTheme(host),
    });
    const fit = new FitAddon();
    terminal.loadAddon(fit);
    terminal.open(host);
    fitRef.current = fit;
    fit.fit();
    // Ctrl+` belongs to the app (it hides the panel), not to the shell.
    terminal.attachCustomKeyEventHandler((event) => !(event.ctrlKey && event.key === "`"));
    terminal.onData((data) => {
      void writeTerminal(workspaceId, data).catch(() => undefined);
    });
    terminal.onResize(({ cols, rows }) => {
      void resizeTerminal(workspaceId, cols, rows).catch(() => undefined);
    });
    const resizeWatcher = new ResizeObserver(() => {
      if (host.clientWidth > 0 && host.clientHeight > 0) fit.fit();
    });
    resizeWatcher.observe(host);
    const themeWatcher = new MutationObserver(() => {
      terminal.options.theme = terminalTheme(host);
    });
    themeWatcher.observe(document.documentElement, { attributes: true });

    setEnded(workspaceId, false);
    openTerminal(workspaceId, projectPath, { cols: terminal.cols, rows: terminal.rows }, (event) => {
      if (stopped) return;
      if (event.kind === "output") {
        terminal.write(event.text);
      } else {
        terminal.write("\r\n\x1b[2m[The shell ended. Use Restart to open a new one.]\x1b[0m\r\n");
        setEnded(workspaceId, true);
      }
    }).catch((error: unknown) => {
      if (!stopped)
        terminal.write(
          `\r\nThe terminal could not start: ${error instanceof Error ? error.message : String(error)}\r\n`,
        );
    });

    return () => {
      stopped = true;
      resizeWatcher.disconnect();
      themeWatcher.disconnect();
      fitRef.current = null;
      terminal.dispose();
      // The shell keeps running (the user may only be visiting Settings); it is stopped when the workspace goes away.
      void detachTerminal(workspaceId).catch(() => undefined);
    };
  }, [workspaceId, projectPath, restarts, setEnded]);

  // Coming back on screen: measure again (a hidden terminal has no size) and take the keyboard.
  useEffect(() => {
    if (!active) return;
    fitRef.current?.fit();
    hostRef.current?.querySelector("textarea")?.focus();
  }, [active]);

  return <div ref={hostRef} className="absolute inset-0 p-2" hidden={!active} />;
}
