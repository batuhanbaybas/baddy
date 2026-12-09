import { X } from "lucide-react";
import { useId } from "react";
import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/primitives";

export type MultiSelectFieldOption = { id: string; label: string };

export type MultiSelectFieldProps = {
  label: string;
  /** A plain sentence under the select. */
  description?: string;
  options: readonly MultiSelectFieldOption[];
  /** The ids that are on. */
  value: readonly string[];
  onChange: (ids: string[]) => void;
  /** The fewest options that must stay on; the last ones cannot be removed. Default 0. */
  minSelected?: number;
  placeholder?: string;
  isDisabled?: boolean;
};

/**
 * A labeled select where several options can be on at once (the list stays open while the user ticks). The
 * options that are on are listed under the select as removable chips, so the trigger never has to fit them.
 */
export function MultiSelectField({
  label,
  description,
  options,
  value,
  onChange,
  minSelected = 0,
  placeholder,
  isDisabled = false,
}: MultiSelectFieldProps) {
  const labelId = useId();
  const selected = options.filter((option) => value.includes(option.id));
  const summary = selected.length === 0 ? (placeholder ?? "") : `${String(selected.length)} selected`;
  const canRemove = selected.length > minSelected;
  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="text-sm font-medium">
        {label}
      </span>
      <Select
        selectionMode="multiple"
        aria-labelledby={labelId}
        value={[...value]}
        onChange={(keys) => {
          onChange(keys.filter((key): key is string => typeof key === "string"));
        }}
        isDisabled={isDisabled}
        className="w-full"
        {...(placeholder === undefined ? {} : { placeholder })}
      >
        <SelectTrigger className="w-full">
          <SelectValue>{() => (summary === "" ? (placeholder ?? "") : summary)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.id} id={option.id}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {selected.length > 0 && (
        <ul aria-label={`${label}: selected`} className="flex flex-wrap gap-1.5">
          {selected.map((option) => (
            <li
              key={option.id}
              className="flex h-6 items-center gap-0.5 rounded-md bg-secondary pl-2 text-xs text-secondary-foreground"
            >
              {option.label}
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Remove ${option.label}`}
                isDisabled={isDisabled || !canRemove}
                onPress={() => {
                  onChange(value.filter((id) => id !== option.id));
                }}
              >
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
    </div>
  );
}
