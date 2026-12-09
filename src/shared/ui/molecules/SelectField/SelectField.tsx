import { useId } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/primitives";

export type SelectFieldOption = { id: string; label: string };

export type SelectFieldProps = {
  label: string;
  /** A plain sentence under the select. */
  description?: string;
  options: readonly SelectFieldOption[];
  value: string | null;
  onChange: (id: string) => void;
  placeholder?: string;
  isDisabled?: boolean;
};

/** A labeled select for forms and settings pages (use `ToolbarSelect` for the compact one under a message box). */
export function SelectField({
  label,
  description,
  options,
  value,
  onChange,
  placeholder,
  isDisabled = false,
}: SelectFieldProps) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="text-sm font-medium">
        {label}
      </span>
      <Select
        aria-labelledby={labelId}
        value={value}
        onChange={(key) => {
          if (typeof key === "string") onChange(key);
        }}
        isDisabled={isDisabled}
        className="w-full"
        {...(placeholder === undefined ? {} : { placeholder })}
      >
        <SelectTrigger className="w-full">
          <SelectValue />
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
