import { cn } from "@/shared/lib";

export type WordmarkProps = {
  /** Sets the size: the wordmark is as large as the text around it (`text-4xl`, ...). */
  className?: string;
  /** Play the intro once: the name appears, the a is struck out and the u drops in. Off for reduced motion. */
  animated?: boolean;
};

/**
 * "baddy" with its joke: the a is struck out in red and a green u is added above it, as in a diff, so bad code
 * becomes buddy code. Read as the plain name by screen readers.
 */
export function Wordmark({ className, animated = false }: WordmarkProps) {
  return (
    <span
      role="img"
      aria-label="baddy"
      className={cn(
        "inline-flex items-center font-medium tracking-tight",
        animated && "motion-safe:animate-wordmark-rise",
        className,
      )}
    >
      <span aria-hidden>b</span>
      <span
        aria-hidden
        className={cn("relative inline-block text-muted-foreground", animated && "motion-safe:animate-wordmark-dim")}
      >
        a
        <i
          className={cn(
            "absolute -inset-x-px top-[52%] h-[0.09em] -rotate-[14deg] rounded-full bg-destructive",
            animated && "motion-safe:animate-wordmark-strike",
          )}
        />
        <span
          className={cn(
            "absolute -top-[0.62em] left-1/2 -translate-x-1/2 text-[0.62em] text-diff-added-foreground",
            animated && "motion-safe:animate-wordmark-drop",
          )}
        >
          u
        </span>
      </span>
      <span aria-hidden>ddy</span>
    </span>
  );
}
