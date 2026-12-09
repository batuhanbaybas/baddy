import type { KeyboardEvent, ReactNode } from "react";
import { ArrowUp, LoaderCircle } from "lucide-react";
import { messageBoxKeyAction } from "@/shared/lib";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
  Kbd,
  KbdGroup,
} from "@/shared/ui/primitives";

export type ComposerProps = {
  value: string;
  onChange: (value: string) => void;
  /** Called on the send button or Enter (Shift + Enter is a new line), only while `canSubmit` and not pending. */
  onSubmit: () => void;
  canSubmit: boolean;
  isPending?: boolean;
  /** Accessible name of the text field. */
  label: string;
  /** Accessible name of the send button. */
  submitLabel: string;
  placeholder?: string;
  /** Controls in the bottom bar, left of the send button (e.g. agent and model pickers). */
  toolbar?: ReactNode;
  /** Message shown under the composer (e.g. why the last send failed). */
  error?: string | null;
  /** Focus the text field when it appears (e.g. an inline comment box opened by the user). */
  autoFocus?: boolean;
  /** Called on Escape; leave out when Escape should do nothing. */
  onCancel?: () => void;
};

/** A chat-style message box: auto-growing text field with a bottom toolbar and a send button. */
export function Composer({
  value,
  onChange,
  onSubmit,
  canSubmit,
  isPending = false,
  label,
  submitLabel,
  placeholder,
  toolbar,
  error,
  autoFocus = false,
  onCancel,
}: ComposerProps) {
  const isSubmittable = canSubmit && !isPending;

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    const action = messageBoxKeyAction(
      {
        key: event.key,
        metaKey: event.metaKey,
        ctrlKey: event.ctrlKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
        isComposing: event.nativeEvent.isComposing,
      },
      onCancel !== undefined,
    );
    if (action === "none") return;
    event.preventDefault();
    if (action === "cancel") onCancel?.();
    else if (isSubmittable) onSubmit();
  }

  return (
    <form
      // A size container, so the toolbar adapts to the pane width (the shortcut hint hides when narrow).
      className="@container flex flex-col gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        if (isSubmittable) onSubmit();
      }}
    >
      <InputGroup className="rounded-xl bg-card shadow-xs dark:bg-card">
        <InputGroupTextarea
          aria-label={label}
          placeholder={placeholder}
          value={value}
          onChange={(event) => {
            onChange(event.currentTarget.value);
          }}
          onKeyDown={handleKeyDown}
          autoFocus={autoFocus}
          className="max-h-48 min-h-14 px-3 pt-3"
        />
        <InputGroupAddon align="block-end" className="gap-1 px-2">
          {/* The pickers wrap onto more lines in a narrow pane instead of pushing the send button out. */}
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">{toolbar}</div>
          <div className="ml-auto flex shrink-0 items-center gap-2 self-end">
            <KbdGroup aria-hidden className="hidden @md:inline-flex">
              <Kbd>↵</Kbd>
            </KbdGroup>
            <InputGroupButton
              type="submit"
              variant="default"
              size="icon-sm"
              aria-label={submitLabel}
              isDisabled={!isSubmittable}
              className="rounded-full"
            >
              {isPending ? <LoaderCircle aria-hidden className="animate-spin" /> : <ArrowUp aria-hidden />}
            </InputGroupButton>
          </div>
        </InputGroupAddon>
      </InputGroup>
      {error && (
        <p role="alert" className="px-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
