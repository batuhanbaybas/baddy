import type { ReactNode } from "react";
import { cn } from "@/shared/lib";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/primitives";

export type ToolbarSelectOption = { id: string; label: string };

export type ToolbarSelectProps = {
  /** Accessible name (the trigger shows only the selected value). */
  label: string;
  options: readonly ToolbarSelectOption[];
  value: string | null;
  onChange: (id: string) => void;
  /** Leading icon inside the trigger. */
  icon?: ReactNode;
  placeholder?: string;
  isDisabled?: boolean;
  className?: string;
};

/** A compact, borderless select for toolbars (e.g. picking the agent or model under a composer). */
export function ToolbarSelect({
  label,
  options,
  value,
  onChange,
  icon,
  placeholder,
  isDisabled = false,
  className,
}: ToolbarSelectProps) {
  return (
    <Select
      aria-label={label}
      value={value}
      onChange={(key) => {
        if (typeof key === "string") onChange(key);
      }}
      isDisabled={isDisabled}
      {...(placeholder === undefined ? {} : { placeholder })}
      className={cn(className)}
    >
      <SelectTrigger
        size="sm"
        className="w-auto gap-1 border-transparent bg-transparent px-2 text-muted-foreground hover:bg-muted hover:text-foreground dark:bg-transparent dark:hover:bg-muted"
      >
        {icon}
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="w-auto">
        {options.map((option) => (
          <SelectItem key={option.id} id={option.id}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
