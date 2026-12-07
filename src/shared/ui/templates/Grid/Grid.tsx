import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/shared/lib";
import { colSpanClasses, type ResponsiveSpan } from "./gridClasses";

const gridVariants = cva("@container grid grid-cols-12", {
  variants: {
    gap: {
      none: "gap-0",
      sm: "gap-gutter-sm",
      md: "gap-gutter",
      lg: "gap-gutter-lg",
    },
  },
  defaultVariants: {
    gap: "md",
  },
});

export type GridProps = ComponentProps<"div"> & VariantProps<typeof gridVariants>;

/**
 * 12-column layout grid. It is also a size container: its items respond to the grid's
 * own width via container queries, so layouts adapt correctly inside resizable panels.
 */
export function Grid({ gap, className, ...props }: GridProps) {
  return <div data-slot="grid" className={cn(gridVariants({ gap }), className)} {...props} />;
}

export type GridItemProps = ComponentProps<"div"> & {
  /** Columns to span: a number, or per-breakpoint spans like `{ base: 12, md: 6, xl: 4 }`. Defaults to full width. */
  span?: ResponsiveSpan;
};

/** A cell of `Grid`. `min-w-0` lets wide content (code, long paths) shrink instead of overflowing the column. */
export function GridItem({ span = 12, className, ...props }: GridItemProps) {
  return <div data-slot="grid-item" className={cn("min-w-0", colSpanClasses(span), className)} {...props} />;
}
