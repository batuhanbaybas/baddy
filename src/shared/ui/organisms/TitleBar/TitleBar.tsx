import type { ReactNode } from "react";
import { cn, hasWindowButtonsInset } from "@/shared/lib";

export type TitleBarProps = {
  /** Controls at the left, right after the window buttons (e.g. the button that shows or hides the left pane). */
  start?: ReactNode;
  /** The middle: a title or tabs. The empty space of the bar moves the window when dragged. */
  children?: ReactNode;
  /** Controls at the right (e.g. the button that shows or hides the right pane). */
  end?: ReactNode;
  /** Leave room at the left for the macOS window buttons; set it for the bar that touches the window's left edge. */
  leadingInset?: boolean;
  /** A line under the bar, separating it from the content. */
  bordered?: boolean;
  className?: string;
};

/**
 * The top row of a column, drawn by the app in place of the system title bar. The workbench puts one at the top
 * of each of its three columns (so each pane's button sits above the pane it controls); a full-window page has
 * one across the top. The macOS window buttons float over the left end of whichever bar touches the window's
 * left edge (`leadingInset`). Its empty space is a drag handle for the window and a double click zooms it.
 */
export function TitleBar({ start, children, end, leadingInset = false, bordered = false, className }: TitleBarProps) {
  return (
    <header
      data-tauri-drag-region
      className={cn("flex h-12 shrink-0 items-center gap-1 px-2", bordered && "border-b", className)}
    >
      {leadingInset && hasWindowButtonsInset() && (
        <div aria-hidden className="w-[72px] shrink-0" data-tauri-drag-region />
      )}
      {start}
      <div className="flex min-w-0 flex-1 items-center" data-tauri-drag-region>
        {children}
      </div>
      {end && <div className="ml-2 flex shrink-0 items-center gap-1.5">{end}</div>}
    </header>
  );
}
