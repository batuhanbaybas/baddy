import { useRef } from "react";
import { Button, DropdownMenu, DropdownMenuItem, DropdownMenuTrigger } from "@/shared/ui/primitives";
import type { ActionMenuAction } from "@/shared/ui/molecules/ActionMenu";

export type ContextMenuProps = {
  /** Where the right-click happened (viewport coordinates). */
  anchor: { x: number; y: number };
  /**
   * Open the menu one frame AFTER `anchor` changed: React Aria measures its anchor when the menu opens,
   * and an anchor that moves in the same render is still measured at its old place.
   */
  isOpen: boolean;
  actions: readonly ActionMenuAction[];
  onClose: () => void;
};

/**
 * The right-click menu: opens at the pointer with a list of actions and closes on choosing one, Escape
 * or a click elsewhere. The caller decides what was clicked (and so which actions) in its own
 * `onContextMenu` handler; this only shows the result. The web view's own menu is replaced, as in a native app.
 */
export function ContextMenu({ anchor, isOpen, actions, onClose }: ContextMenuProps) {
  // An invisible, zero-size anchor at the pointer: the menu is positioned against it.
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <DropdownMenuTrigger
      isOpen={isOpen && actions.length > 0}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <Button
        ref={anchorRef}
        aria-hidden
        excludeFromTabOrder
        // `transition-none`: the Button style animates `left` / `top`, and the menu is measured mid-slide.
        className="fixed size-0 p-0 opacity-0 transition-none"
        style={{ left: anchor.x, top: anchor.y }}
      />
      <DropdownMenu
        placement="bottom start"
        offset={0}
        className="w-auto min-w-44"
        onAction={(key) => {
          actions.find((action) => action.id === key)?.onAction();
        }}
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
