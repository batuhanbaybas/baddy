import { useId } from "react";
import { FolderOpen, LoaderCircle, TriangleAlert } from "lucide-react";
import { Button } from "@/shared/ui/primitives";

export type FolderPickerFieldProps = {
  label: string;
  /** The chosen folder's path, or `null` before one is chosen. */
  path: string | null;
  /** Opens the folder picker (the caller does the actual picking). */
  onChoose: () => void;
  isPending?: boolean;
  /** Extra info about the chosen folder (e.g. its git branch). */
  description?: string | null;
  /** A non-blocking concern about the chosen folder. */
  warning?: string | null;
  /** Why the folder cannot be used, or why picking failed. */
  errorMessage?: string | null;
};

/** A labelled "Choose folder…" button that shows the chosen path, with optional description/warning/error. */
export function FolderPickerField({
  label,
  path,
  onChoose,
  isPending = false,
  description,
  warning,
  errorMessage,
}: FolderPickerFieldProps) {
  const labelId = useId();
  const pathId = useId();
  const messageId = useId();
  const hasMessage = Boolean(errorMessage ?? warning ?? description);
  const describedBy = [path ? pathId : "", hasMessage ? messageId : ""].filter(Boolean).join(" ");

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-2">
      <span id={labelId} className="text-sm leading-none font-medium">
        {label}
      </span>
      <div className="flex min-w-0 items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onPress={onChoose}
          isDisabled={isPending}
          {...(describedBy ? { "aria-describedby": describedBy } : {})}
          className="shrink-0"
        >
          {isPending ? <LoaderCircle aria-hidden className="animate-spin" /> : <FolderOpen aria-hidden />}
          {path ? "Change…" : "Choose folder…"}
        </Button>
        {path && (
          <span id={pathId} title={path} className="min-w-0 truncate font-mono text-xs text-muted-foreground">
            {path}
          </span>
        )}
      </div>
      {errorMessage ? (
        <p id={messageId} role="alert" className="text-xs text-destructive">
          {errorMessage}
        </p>
      ) : warning ? (
        <p id={messageId} className="flex items-start gap-1.5 text-xs text-warning-foreground">
          <TriangleAlert aria-hidden className="mt-px size-3.5 shrink-0" />
          {warning}
        </p>
      ) : description ? (
        <p id={messageId} className="text-xs text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  );
}
