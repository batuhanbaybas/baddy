import type { ReactNode } from "react";
import { Label, RadioButton, RadioField, RadioGroup } from "react-aria-components";
import { cn } from "@/shared/lib";

export type OptionCard<T extends string> = {
  id: T;
  title: string;
  description: string;
  icon?: ReactNode;
  /** Content pinned to the right edge of the card (a status badge, say). */
  end?: ReactNode;
};

export type OptionCardGroupProps<T extends string> = {
  label: string;
  /** Keep the label for screen readers only (the surrounding page already says what the cards are). */
  hideLabel?: boolean;
  options: readonly OptionCard<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Lay the cards out side by side (wrapping when narrow) instead of stacked: for short options. */
  inline?: boolean;
  className?: string;
};

/** Pick one of a few options shown as cards (icon, title, description). A radio group: arrow keys move. */
export function OptionCardGroup<T extends string>({
  label,
  hideLabel = false,
  options,
  value,
  onChange,
  inline = false,
  className,
}: OptionCardGroupProps<T>) {
  return (
    <RadioGroup
      value={value}
      onChange={(next) => {
        const option = options.find((candidate) => candidate.id === next);
        if (option) onChange(option.id);
      }}
      className={cn("flex flex-col gap-2", className)}
    >
      <Label className={cn("text-sm font-medium", hideLabel && "sr-only")}>{label}</Label>
      <div className={cn("flex gap-2", inline ? "flex-row flex-wrap" : "flex-col")}>
        {options.map((option) => (
          <RadioField key={option.id} value={option.id} className={cn(inline && "min-w-36 flex-1")}>
            <RadioButton className="flex h-full cursor-default flex-wrap items-start gap-x-3 gap-y-2 rounded-lg border p-3 outline-none transition-colors data-focus-visible:ring-3 data-focus-visible:ring-ring/50 data-hovered:bg-muted/50 data-selected:border-primary data-selected:bg-primary/10 [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground">
              {option.icon}
              <span className="flex min-w-32 flex-1 flex-col gap-0.5">
                <span className="text-sm font-medium">{option.title}</span>
                <span className="text-xs text-muted-foreground">{option.description}</span>
              </span>
              {option.end && <span className="ml-auto">{option.end}</span>}
            </RadioButton>
          </RadioField>
        ))}
      </div>
    </RadioGroup>
  );
}
