import { FieldError, Text, TextField } from "react-aria-components";
import { Label, Textarea } from "@/shared/ui/primitives";

export type TextAreaFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Shown under the field and marks it invalid when set. */
  errorMessage?: string | null;
  /** Helper text under the field (hidden while an error is shown). */
  description?: string;
  placeholder?: string;
};

/** A labelled multi-line text input with optional description and error message. */
export function TextAreaField({ label, value, onChange, errorMessage, description, placeholder }: TextAreaFieldProps) {
  const isInvalid = Boolean(errorMessage);
  return (
    <TextField
      value={value}
      onChange={onChange}
      isInvalid={isInvalid}
      validationBehavior="aria"
      className="flex flex-col gap-2"
    >
      <Label>{label}</Label>
      <Textarea className="max-h-64 min-h-32" {...(placeholder === undefined ? {} : { placeholder })} />
      {description && !isInvalid && (
        <Text slot="description" className="text-xs text-muted-foreground">
          {description}
        </Text>
      )}
      <FieldError className="text-xs text-destructive">{errorMessage}</FieldError>
    </TextField>
  );
}
