import { useId, type ReactNode } from "react";

export type SidebarGroupProps = {
  title: string;
  icon?: ReactNode;
  /** Controls at the right of the group header (e.g. an icon button that adds an item). */
  actions?: ReactNode;
  children: ReactNode;
};

/** A titled group of sidebar rows, e.g. one project and its workspaces. */
export function SidebarGroup({ title, icon, actions, children }: SidebarGroupProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col">
      <header className="flex h-8 items-center gap-2 pr-1 pl-2 text-sm font-medium text-sidebar-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground">
        {icon}
        <h3 id={headingId} className="min-w-0 flex-1 truncate">
          {title}
        </h3>
        {actions && <div className="flex shrink-0 items-center gap-0.5">{actions}</div>}
      </header>
      {/* Rows are indented under the header so the nesting is visible. */}
      <div className="flex flex-col gap-0.5 pl-3">{children}</div>
    </section>
  );
}
