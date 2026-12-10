import type { FileChange } from "@/shared/types";
import { Dialog } from "@/shared/ui";
import { RevertConfirm } from "./RevertConfirm";

export type RevertDialogProps = {
  /** The change waiting for confirmation; the dialog is open while this is set. */
  file: FileChange | null;
  onRevert: (file: FileChange) => Promise<void>;
  onClose: () => void;
};

/** The dialog around `RevertConfirm`. */
export function RevertDialog({ file, onRevert, onClose }: RevertDialogProps) {
  return (
    <Dialog
      isOpen={file !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      {file && (
        <RevertConfirm
          key={file.path}
          file={file}
          onRevert={() => onRevert(file)}
          onDone={onClose}
        />
      )}
    </Dialog>
  );
}
