import { joinPath, type EntryKind } from "@/features/workspace/lib/entries";
import { splitPath } from "@/features/workspace/lib/changes";
import { DeleteEntryConfirm } from "@/features/workspace/ui/DeleteEntryConfirm";
import { EntryNameForm } from "@/features/workspace/ui/EntryNameForm";
import { Dialog } from "@/shared/ui";

/** What the file tree's dialog is asking about: a new entry, a new name, or a confirmed delete. */
export type PendingEntryAction =
  | { type: "create"; kind: EntryKind; parentDir: string }
  | { type: "rename"; kind: EntryKind; path: string }
  | { type: "delete"; kind: EntryKind; path: string };

export type EntryDialogProps = {
  /** The dialog is open while this is set. */
  pending: PendingEntryAction | null;
  folderName: string;
  /** Names already in the folder the entry is in, so a taken name is caught before anything is sent. */
  siblings: readonly string[];
  onClose: () => void;
  onCreate: (kind: EntryKind, parentDir: string, name: string) => Promise<void>;
  onRename: (path: string, name: string) => Promise<string>;
  onDelete: (path: string) => Promise<void>;
};

/** The file tree's dialog: naming a new file or folder, renaming one, or confirming a delete. */
export function EntryDialog({
  pending,
  folderName,
  siblings,
  onClose,
  onCreate,
  onRename,
  onDelete,
}: EntryDialogProps) {
  return (
    <Dialog
      isOpen={pending !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      {pending?.type === "create" && (
        <EntryNameForm
          key={`${pending.kind}:${pending.parentDir}`}
          mode="create"
          kind={pending.kind}
          parentName={pending.parentDir === "" ? folderName : joinPath("", pending.parentDir)}
          siblings={siblings}
          onSubmit={(name) => onCreate(pending.kind, pending.parentDir, name)}
        />
      )}
      {pending?.type === "rename" && (
        <EntryNameForm
          key={pending.path}
          mode="rename"
          kind={pending.kind}
          currentName={splitPath(pending.path).name}
          siblings={siblings}
          onSubmit={async (name) => {
            await onRename(pending.path, name);
            onClose();
          }}
        />
      )}
      {pending?.type === "delete" && (
        <DeleteEntryConfirm
          key={pending.path}
          name={pending.path}
          kind={pending.kind}
          onDelete={() => onDelete(pending.path)}
          onDone={onClose}
        />
      )}
    </Dialog>
  );
}
