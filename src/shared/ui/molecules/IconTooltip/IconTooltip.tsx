import type { ReactElement } from "react";
import { isApplePlatform, shortcutKeys } from "@/shared/lib";
import { Kbd, KbdGroup, Tooltip, TooltipTrigger } from "@/shared/ui/primitives";

export type IconTooltipProps = {
  /** What the control does or is called, e.g. "Hide workspaces". */
  label: string;
  /** Its keyboard shortcut in CodeMirror notation (`Mod-b`), shown as key caps next to the label. */
  shortcut?: string;
  placement?: "top" | "bottom" | "left" | "right";
  /** The control; a button or any focusable element. */
  children: ReactElement;
};

/**
 * A tooltip for an icon-only control: the name (and shortcut) appear when the pointer rests on it or it gets keyboard
 * focus. The control keeps its own `aria-label`; this is for sighted users.
 */
export function IconTooltip({ label, shortcut, placement = "bottom", children }: IconTooltipProps) {
  return (
    <TooltipTrigger delay={300} closeDelay={0}>
      {children}
      <Tooltip placement={placement}>
        {label}
        {shortcut && (
          <KbdGroup>
            {shortcutKeys(shortcut, isApplePlatform(navigator.userAgent)).map((cap) => (
              <Kbd key={cap}>{cap}</Kbd>
            ))}
          </KbdGroup>
        )}
      </Tooltip>
    </TooltipTrigger>
  );
}
