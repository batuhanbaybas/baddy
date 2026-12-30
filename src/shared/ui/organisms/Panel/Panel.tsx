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

const titleVariants = cva("", {
  variants: {
    titleStyle: {
      section: "text-xs font-medium tracking-wide text-muted-foreground uppercase",
      name: "text-sm font-semibold",
      path: "font-mono text-xs font-medium text-muted-foreground",
    },
  },
});

export type PanelProps = Omit<ComponentProps<"section">, "title"> &
  VariantProps<typeof panelVariants> & {
    /** Short heading shown in the panel header (e.g. "Workspaces"). */
    title: string;
    /** Optional controls rendered at the right side of the header (icon buttons, menus). */
    actions?: ReactNode;
    /** `section`: small caps label (default). `name`: something's own name. `path`: a file path, in monospace. */
    titleStyle?: "section" | "name" | "path";
    /** Shown before the title. */
    icon?: ReactNode;
  };

/** A full-height pane with a fixed header and a scrollable body, like a VS Code side bar view. */
export function Panel({
  title,
  actions,
  icon,
  titleStyle = "section",
  surface,
  className,
  children,
  ...props
}: PanelProps) {
  const headingId = useId();

  return (
    <section
      data-slot="panel"
      aria-labelledby={headingId}
      className={cn(panelVariants({ surface }), className)}
      {...props}
    >
      <header data-tauri-drag-region className="flex h-10 shrink-0 items-center justify-between gap-2 border-b px-3">
        <div data-tauri-drag-region className="flex min-w-0 items-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0">
          {icon}
          <h2
            id={headingId}
            data-tauri-drag-region
            className={cn("truncate", titleVariants({ titleStyle }))}
            title={titleStyle === "section" ? undefined : title}
          >
            {title}
          </h2>
        </div>
        {actions && <div className="flex min-w-0 items-center gap-1">{actions}</div>}
      </header>
      <div className="min-h-0 flex-1 overflow-auto">{children}</div>
    </section>
  );
}
