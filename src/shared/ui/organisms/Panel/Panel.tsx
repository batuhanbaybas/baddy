import { useId, type ComponentProps, type ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/shared/lib";

const panelVariants = cva("flex h-full min-h-0 flex-col", {
  variants: {
    surface: {
      default: "bg-background text-foreground",
      sidebar: "bg-sidebar text-sidebar-foreground",
    },
  },
  defaultVariants: {
    surface: "default",
  },
});

export type PanelProps = Omit<ComponentProps<"section">, "title"> &
  VariantProps<typeof panelVariants> & {
    /** Short heading shown in the panel header (e.g. "Workspaces"). */
    title: string;
    /** Optional controls rendered at the right side of the header (icon buttons, menus). */
    actions?: ReactNode;
  };

/** A full-height pane with a fixed header and a scrollable body, like a VS Code side bar view. */
export function Panel({ title, actions, surface, className, children, ...props }: PanelProps) {
  const headingId = useId();

  return (
    <section
      data-slot="panel"
      aria-labelledby={headingId}
      className={cn(panelVariants({ surface }), className)}
      {...props}
    >
      <header className="flex h-10 shrink-0 items-center justify-between gap-2 border-b px-3">
        <h2
          id={headingId}
          className="truncate text-xs font-medium tracking-wide text-muted-foreground uppercase"
        >
          {title}
        </h2>
        {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      </header>
      <div className="min-h-0 flex-1 overflow-auto">{children}</div>
    </section>
  );
}
