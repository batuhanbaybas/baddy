import type { ReactNode } from "react";
import { Ellipsis } from "lucide-react";
import { Button, DropdownMenu, DropdownMenuItem, DropdownMenuTrigger } from "@/shared/ui/primitives";
import { cn } from "@/shared/lib";

export type ActionMenuAction = {
  id: string;
  label: string;
  icon?: ReactNode;
  /** `destructive` for actions that remove something. */
  variant?: "default" | "destructive";
  onAction: () => void;
};

export type ActionMenuProps = {
  /** Accessible name of the "…" trigger, e.g. "Workspace actions for Tokyo". */
  label: string;
  actions: readonly ActionMenuAction[];
  className?: string | undefined;
};

/** A "…" icon button that opens a menu of actions for one item (a row, a group header). */
export function ActionMenu({ label, actions, className }: ActionMenuProps) {
  return (
    <DropdownMenuTrigger>
      <Button variant="ghost" size="icon-xs" aria-label={label} className={cn(className)}>
        <Ellipsis aria-hidden />
      </Button>
      <DropdownMenu
        placement="bottom end"
        className="w-auto"
        onAction={(key) => actions.find((action) => action.id === key)?.onAction()}
      >
        {actions.map((action) => (
          <DropdownMenuItem
            key={action.id}
            id={action.id}
            textValue={action.label}
            variant={action.variant ?? "default"}
          >
            {action.icon}
            {action.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenu>
    </DropdownMenuTrigger>
  );
}
