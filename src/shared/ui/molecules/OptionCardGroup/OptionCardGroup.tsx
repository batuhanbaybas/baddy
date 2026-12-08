import type { ReactNode } from "react";
import { Label, RadioButton, RadioField, RadioGroup } from "react-aria-components";
import { cn } from "@/shared/lib";

export type OptionCard<T extends string> = {
  id: T;
  title: string;
  description: string;
  icon?: ReactNode;
};

export type OptionCardGroupProps<T extends string> = {
  label: string;
  options: readonly OptionCard<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

/** Pick one of a few options shown as cards (icon, title, description). A radio group: arrow keys move. */
export function OptionCardGroup<T extends string>({
  label,
  options,
  value,
  onChange,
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
      <Label className="text-sm font-medium">{label}</Label>
      <div className="flex flex-col gap-2">
        {options.map((option) => (
          <RadioField key={option.id} value={option.id}>
            <RadioButton className="flex cursor-default items-start gap-3 rounded-lg border p-3 outline-none transition-colors data-focus-visible:ring-3 data-focus-visible:ring-ring/50 data-hovered:bg-muted/50 data-selected:border-primary data-selected:bg-primary/10 [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground">
              {option.icon}
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium">{option.title}</span>
                <span className="text-xs text-muted-foreground">{option.description}</span>
              </span>
            </RadioButton>
          </RadioField>
        ))}
      </div>
    </RadioGroup>
  );
}
