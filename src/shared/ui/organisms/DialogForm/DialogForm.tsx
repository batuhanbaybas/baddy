import type { ReactNode, SubmitEvent } from "react";
import {
  Button,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/primitives";

export type DialogFormProps = {
  title: string;
  description?: ReactNode;
  /** Label of the primary (submit) button. */
  submitLabel: string;
  /** `destructive` for confirmations that remove something. */
  submitVariant?: "default" | "destructive";
  /** Called on submit (button or Enter in a field). */
  onSubmit: () => void;
  /** The form fields (none for a plain confirmation). */
  children?: ReactNode;
};

/**
 * Standard layout for a form inside a `Dialog`: title + description, fields, and a footer with
 * Cancel and the submit button. Put it inside `<Dialog>` so its state resets every time the dialog opens.
 */
export function DialogForm({
  title,
  description,
  submitLabel,
  submitVariant = "default",
  onSubmit,
  children,
}: DialogFormProps) {
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
      </DialogHeader>
      {children}
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
        <Button type="submit" variant={submitVariant}>
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
