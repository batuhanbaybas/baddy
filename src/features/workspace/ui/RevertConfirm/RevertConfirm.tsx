import { describeRevert } from "@/features/workspace/lib/revert";
import type { FileChange } from "@/shared/types";
import { DialogForm } from "@/shared/ui";

export type RevertConfirmProps = {
  file: FileChange;
  /** Discards the changes; rejects with the reason when that fails. */
  onRevert: () => Promise<void>;
  onDone: () => void;
};

/** Confirms discarding one file's changes: says what comes back and what is kept, since it cannot be undone as such. */
export function RevertConfirm({ file, onRevert, onDone }: RevertConfirmProps) {
  const { title, consequence } = describeRevert(file);
  return (
    <DialogForm
      title={title}
      description={
        <>
          <span className="font-medium text-foreground">{file.path}</span> {consequence}
        </>
      }
      submitLabel="Revert changes"
      submitVariant="destructive"
      onSubmit={() => {
        onRevert().then(onDone, onDone);
      }}
    />
  );
}
