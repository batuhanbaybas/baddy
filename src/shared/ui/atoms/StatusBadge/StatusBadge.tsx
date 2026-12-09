import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/shared/lib";

const statusBadgeVariants = cva(
  "inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      tone: {
        neutral: "bg-muted text-muted-foreground",
        success: "bg-success text-success-foreground",
        warning: "bg-warning text-warning-foreground",
        destructive: "bg-destructive/10 text-foreground [&>[data-slot=status-dot]]:text-destructive",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export type StatusBadgeProps = Omit<ComponentProps<"span">, "children"> &
  VariantProps<typeof statusBadgeVariants> & {
    /** The state in words; the color alone never carries the meaning. */
    label: string;
  };

/** A small pill with a colored dot and a word: "Connected", "Not signed in"... */
export function StatusBadge({ tone, label, className, ...props }: StatusBadgeProps) {
  return (
    <span data-slot="status-badge" className={cn(statusBadgeVariants({ tone }), className)} {...props}>
      <span data-slot="status-dot" aria-hidden className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
