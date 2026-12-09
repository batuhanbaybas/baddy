import { PanelLeft, PanelRight } from "lucide-react";
import { Button } from "@/shared/ui/primitives";
import { IconTooltip } from "@/shared/ui/molecules/IconTooltip";

export type PaneToggleButtonProps = {
  side: "left" | "right";
  /** Whether the pane is showing; the button looks pressed while it is. */
  isOpen: boolean;
  /** What the pane holds, in words ("workspaces"); the button says "Hide workspaces" / "Show workspaces". */
  name: string;
  /** `aria-keyshortcuts` of the shortcut that does the same. */
  keyShortcuts?: string | undefined;
  /** The same shortcut in CodeMirror notation (`Mod-b`), shown in the tooltip. */
  shortcut?: string | undefined;
  onToggle: () => void;
};

/** An icon button for the title bar that shows or hides one side pane (the icon shows which side). */
export function PaneToggleButton({ side, isOpen, name, keyShortcuts, shortcut, onToggle }: PaneToggleButtonProps) {
  const Icon = side === "left" ? PanelLeft : PanelRight;
  const label = `${isOpen ? "Hide" : "Show"} ${name}`;
  return (
    <IconTooltip label={label} {...(shortcut === undefined ? {} : { shortcut })}>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={label}
        aria-pressed={isOpen}
        {...(keyShortcuts === undefined ? {} : { "aria-keyshortcuts": keyShortcuts })}
        className="text-muted-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
        onPress={onToggle}
      >
        <Icon aria-hidden />
      </Button>
    </IconTooltip>
  );
}
