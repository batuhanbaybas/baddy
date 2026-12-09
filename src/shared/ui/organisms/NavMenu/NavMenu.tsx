import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/shared/lib";
import { Button } from "@/shared/ui/primitives";
import { IconTooltip } from "@/shared/ui/molecules/IconTooltip";
import { useCompactNav } from "./compactNav";

export type NavMenuProps = ComponentProps<"nav"> & {
  /** Accessible name of the navigation landmark. */
  label: string;
};

/** A vertical menu of full-width items (e.g. the app menu at the top of the left sidebar). */
export function NavMenu({ label, className, children, ...props }: NavMenuProps) {
  const compact = useCompactNav();
  return (
    <nav
      aria-label={label}
      className={cn("flex flex-col gap-0.5 p-2", compact && "items-center", className)}
      {...props}
    >
      {children}
    </nav>
  );
}

export type NavMenuItemProps = Omit<ComponentProps<typeof Button>, "children" | "variant" | "size"> & {
  icon: ReactNode;
  label: string;
};

/**
 * One NavMenu row: icon + label (icon only while the sidebar is collapsed). It is a regular (React Aria) button, so it can also be the trigger of a
 * popover or menu.
 */
export function NavMenuItem({ icon, label, className, ...props }: NavMenuItemProps) {
  const compact = useCompactNav();
  if (compact) {
    // Collapsed sidebar: the icon alone, named for screen readers and by a tooltip.
    return (
      <IconTooltip label={label} placement="right">
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label={label}
          className={cn("text-sidebar-foreground [&_svg:not([class*='size-'])]:size-5", className)}
          {...props}
        >
          {icon}
        </Button>
      </IconTooltip>
    );
  }
  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn("w-full justify-start gap-2 font-normal text-sidebar-foreground", className)}
      {...props}
    >
      {icon}
      <span className="truncate">{label}</span>
    </Button>
  );
}
