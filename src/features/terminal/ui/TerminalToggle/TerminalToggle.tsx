import { SquareTerminal } from "lucide-react";
import { useTerminalVisible, useToggleTerminal } from "@/features/terminal/model/store";
import { Button, IconTooltip } from "@/shared/ui";

/** The title bar button that shows or hides the terminal (pressed while it shows). */
export function TerminalToggle({ workspaceId }: { workspaceId: string | null }) {
  const visible = useTerminalVisible();
  const toggle = useToggleTerminal(workspaceId);
  return (
    <IconTooltip label={visible ? "Hide the terminal" : "Show the terminal"} shortcut="Ctrl-`">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Terminal"
        aria-pressed={visible}
        isDisabled={workspaceId === null}
        className="aria-pressed:bg-accent"
        onPress={toggle}
      >
        <SquareTerminal aria-hidden />
      </Button>
    </IconTooltip>
  );
}
