import type { ReactNode } from "react";
import { useCompactNav } from "@/shared/ui/organisms/NavMenu";

export type SidebarLayoutProps = {
  /** Fixed area at the top (e.g. the app menu); stays in place while the content below scrolls. */
  menu?: ReactNode;
  /** The sidebar's main content (usually a Panel), filling the remaining height. */
  children: ReactNode;
};

/** Stacks an optional menu above a sidebar's content. While the sidebar is collapsed to a rail (`CompactNavProvider`) only the menu remains, as icons. Layout only. */
export function SidebarLayout({ menu, children }: SidebarLayoutProps) {
  // Collapsed to a rail: only the menu's icons stay.
  const compact = useCompactNav();
  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar">
      {menu && <div className={compact ? "shrink-0" : "shrink-0 border-b"}>{menu}</div>}
      {!compact && <div className="min-h-0 flex-1">{children}</div>}
    </div>
  );
}
