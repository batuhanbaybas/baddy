import { cn } from "@/shared/lib";

export type WordmarkProps = {
  /** Sets the size: the wordmark is as large as the text around it (`text-4xl`, ...). */
  className?: string;
};

/**
 * "baddy" with its joke: the a is struck out in red and a green u is added above it, as in a diff, so bad code
 * becomes buddy code. Read as the plain name by screen readers.
 */
export function Wordmark({ className }: WordmarkProps) {
  return (
    <span
      role="img"
      aria-label="baddy"
      className={cn("inline-flex items-center font-medium tracking-tight", className)}
    >
      <span aria-hidden>b</span>
      <span aria-hidden className="relative inline-block text-muted-foreground">
        a
        <i className="absolute -inset-x-px top-[52%] h-[0.09em] -rotate-[14deg] rounded-full bg-destructive" />
        <span className="absolute -top-[0.62em] left-1/2 -translate-x-1/2 text-[0.62em] text-diff-added-foreground">
          u
        </span>
      </span>
      <span aria-hidden>ddy</span>
    </span>
  );
}
