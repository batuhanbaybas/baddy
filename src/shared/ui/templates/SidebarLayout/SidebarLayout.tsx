import type { ReactNode } from "react";

export type SidebarLayoutProps = {
  /** Fixed area at the top (e.g. the app menu); stays in place while the content below scrolls. */
  menu?: ReactNode;
  /** The sidebar's main content (usually a Panel), filling the remaining height. */
  children: ReactNode;
};

/** Stacks an optional menu above a sidebar's content. While the sidebar is collapsed to a rail (`CompactNavProvider`) the menu shows only icons and the children choose a compact form (`useCompactNav`). Layout only. */
export function SidebarLayout({ menu, children }: SidebarLayoutProps) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar">
      {menu && <div className="shrink-0 border-b">{menu}</div>}
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </div>
  );
}
