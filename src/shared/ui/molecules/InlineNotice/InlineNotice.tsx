import type { ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/shared/lib";

const noticeVariants = cva(
  "flex flex-wrap items-center justify-end gap-x-3 gap-y-2 border-b px-3 py-2 text-sm [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      tone: {
        info: "bg-muted text-foreground [&_svg]:text-muted-foreground",
        warning: "bg-warning text-foreground [&_svg]:text-warning-foreground",
        destructive: "bg-destructive/10 text-foreground [&_svg]:text-destructive",
      },
    },
    defaultVariants: { tone: "info" },
  },
);

export type InlineNoticeProps = VariantProps<typeof noticeVariants> & {
  icon?: ReactNode;
  children: ReactNode;
  /** Buttons that resolve the situation, at the end of the row. */
  actions?: ReactNode;
  className?: string | undefined;
};

/** A full-width notice row at the top of a pane (e.g. "This file changed on disk"), with optional actions. */
export function InlineNotice({ tone, icon, children, actions, className }: InlineNoticeProps) {
  return (
    <div role={tone === "info" ? "status" : "alert"} className={cn(noticeVariants({ tone }), className)}>
      {/* The text keeps at least ~16rem; when the pane is narrower the actions wrap onto their own row. */}
      <div className="flex min-w-0 flex-[1_1_16rem] items-start gap-2">
        {icon && <span className="mt-0.5 flex">{icon}</span>}
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-1.5">{actions}</div>}
    </div>
  );
}
