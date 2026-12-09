import { useId } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/primitives";

export type MultiSelectFieldOption = { id: string; label: string };

export type MultiSelectFieldProps = {
  label: string;
  /** A plain sentence under the select. */
  description?: string;
  options: readonly MultiSelectFieldOption[];
  /** The ids that are on. */
  value: readonly string[];
  onChange: (ids: string[]) => void;
  placeholder?: string;
  isDisabled?: boolean;
};

/** A labeled select where several options can be on at once (the list stays open while the user ticks). */
export function MultiSelectField({
  label,
  description,
  options,
  value,
  onChange,
  placeholder,
  isDisabled = false,
}: MultiSelectFieldProps) {
  const labelId = useId();
  const summary = options
    .filter((option) => value.includes(option.id))
    .map((option) => option.label)
    .join(", ");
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
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
    </div>
  );
}
