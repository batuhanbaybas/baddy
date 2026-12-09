import { DialogForm } from "@/shared/ui";

export type DeleteEntryConfirmProps = {
  name: string;
  kind: "file" | "folder";
  /** Moves it to the Trash; rejects with the reason when that fails. */
  onDelete: () => Promise<void>;
  onDone: () => void;
};

/** Confirms deleting a file or folder. It goes to the Trash, so nothing is lost for good. */
export function DeleteEntryConfirm({ name, kind, onDelete, onDone }: DeleteEntryConfirmProps) {
  return (
    <DialogForm
      title={kind === "file" ? "Delete file?" : "Delete folder?"}
      description={
        <>
          <span className="font-medium text-foreground">{name}</span>
          {kind === "folder" ? " and everything inside it" : ""} will be moved to the Trash. You can restore it from
          there.
        </>
      }
      submitLabel={kind === "file" ? "Delete file" : "Delete folder"}
      submitVariant="destructive"
      onSubmit={() => {
        onDelete().then(onDone, onDone);
      }}
    />
  );
}
