import type { ComponentProps } from "react";
import { cn } from "@/shared/lib";

export type LogoMarkProps = Omit<ComponentProps<"svg">, "children" | "viewBox"> & {
  /** Draw the rounded tile behind the letter (the app icon); without it only the letter is drawn. */
  tile?: boolean;
};

/**
 * The app's mark: a lowercase "b" whose stem is a diff: added (green) above, removed (red) below. Colors come from
 * the theme tokens, so it follows light/dark.
 */
export function LogoMark({ tile = true, className, ...props }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      role="img"
      aria-label="baddy"
      className={cn("size-10 shrink-0", className)}
      fill="none"
      {...props}
    >
      {tile && <rect width="120" height="120" rx="28" className="fill-muted" />}
      <path d="M42 26 V59" strokeWidth="10" strokeLinecap="round" className="stroke-diff-added-foreground" />
      <path d="M42 59 V92" strokeWidth="10" className="stroke-destructive" />
      <circle cx="42" cy="92" r="5" className="fill-destructive" />
      <circle cx="67" cy="70" r="20" strokeWidth="10" className="stroke-foreground" />
    </svg>
  );
}
