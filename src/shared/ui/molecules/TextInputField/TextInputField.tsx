import { FieldError, Text, TextField } from "react-aria-components";
import { cn } from "@/shared/lib";
import { Input, Label } from "@/shared/ui/primitives";

export type TextInputFieldProps = {
  label: string;
  /** Keep the label for screen readers only (e.g. a search box whose placeholder says what it is). */
  hideLabel?: boolean;
  value: string;
  onChange: (value: string) => void;
  /** Shown under the field and marks it invalid when set. */
  errorMessage?: string | null;
  /** Helper text under the field (hidden while an error is shown). */
  description?: string;
  placeholder?: string;
  maxLength?: number;
  autoFocus?: boolean;
  /** Select the whole value on focus, so typing replaces a suggested value. */
  selectOnFocus?: boolean;
  isRequired?: boolean;
  className?: string;
};

/** A labelled single-line text input with optional description and error message (React Aria TextField). */
export function TextInputField({
  label,
  hideLabel = false,
  value,
  onChange,
  errorMessage,
  description,
  placeholder,
  maxLength,
  autoFocus = false,
  selectOnFocus = false,
  isRequired = false,
  className,
}: TextInputFieldProps) {
  const isInvalid = Boolean(errorMessage);

  return (
    <TextField
      value={value}
      onChange={onChange}
      isInvalid={isInvalid}
      // Validation comes from the caller (errorMessage); native browser validation would block submit.
      validationBehavior="aria"
      isRequired={isRequired}
      autoFocus={autoFocus}
      {...(maxLength === undefined ? {} : { maxLength })}
      className={cn("flex flex-col gap-2", className)}
    >
      <Label className={cn(hideLabel && "sr-only")}>{label}</Label>
      <Input
        {...(placeholder === undefined ? {} : { placeholder })}
        {...(selectOnFocus
          ? {
              onFocus: (event) => {
                event.currentTarget.select();
              },
            }
          : {})}
      />
      {description && !isInvalid && (
        <Text slot="description" className="text-xs text-muted-foreground">
          {description}
        </Text>
      )}
      <FieldError className="text-xs text-destructive">{errorMessage}</FieldError>
    </TextField>
  );
}
