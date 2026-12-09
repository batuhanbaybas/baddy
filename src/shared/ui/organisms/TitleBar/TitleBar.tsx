import type { ReactNode } from "react";
import { cn, hasWindowButtonsInset } from "@/shared/lib";

export type TitleBarProps = {
  /** Controls at the left, right after the window buttons (e.g. the button that shows or hides the left pane). */
  start?: ReactNode;
  /** The middle: a title or tabs. The empty space of the bar moves the window when dragged. */
  children?: ReactNode;
  /** Controls at the right (e.g. the button that shows or hides the right pane). */
  end?: ReactNode;
  className?: string;
};

/**
 * The window's top bar, drawn by the app in place of the system title bar (the macOS window buttons float over
 * its left end, so it keeps that room free). Its empty space is a drag handle for the window and a double click
 * zooms it, like a native title bar. Every screen starts with one, so the window buttons never cover content.
 */
export function TitleBar({ start, children, end, className }: TitleBarProps) {
  return (
    <header
      data-tauri-drag-region
      className={cn("flex h-11 shrink-0 items-center gap-1 bg-background px-2 text-foreground", className)}
    >
      {hasWindowButtonsInset() && <div aria-hidden className="w-[72px] shrink-0" data-tauri-drag-region />}
      {start}
      <div className="flex min-w-0 flex-1 items-center" data-tauri-drag-region>
        {children}
      </div>
      {end}
    </header>
  );
}
