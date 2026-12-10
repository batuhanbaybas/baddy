import { useState } from "react";
import { toAppError } from "@/lib/tauri";
import { entryFailureMessage, validateEntryName, type EntryKind } from "@/features/workspace/lib/entries";
import { DialogForm, TextInputField } from "@/shared/ui";

export type EntryNameFormProps = {
  kind: EntryKind;
  /** Names already in that folder, so a taken name is caught before anything is sent. */
  siblings: readonly string[];
} & (
  | {
      mode: "create";
      /** Where it will be created, as shown to the user (the folder's name, or the project's). */
      parentName: string;
    }
  | {
      mode: "rename";
      /** The entry's current name: the field starts with it, selected, and it is not a "taken" name. */
      currentName: string;
    }
) & {
    /** Creates or renames the entry; rejects with the reason (e.g. the name was taken meanwhile). */
    onSubmit: (name: string) => Promise<void>;
  };

/**
 * "New file" / "New folder" / "Rename": one name field in a dialog. Remounts for every opening, so it
 * starts fresh (empty, or with the current name selected so typing replaces it).
 */
export function EntryNameForm(props: EntryNameFormProps) {
  const { kind, siblings, onSubmit } = props;
  const isRename = props.mode === "rename";
  const [name, setName] = useState(props.mode === "rename" ? props.currentName : "");
  const [showErrors, setShowErrors] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const taken = isRename ? siblings.filter((sibling) => sibling !== props.currentName) : siblings;
  const error =
    isRename && name.trim() === props.currentName ? "Enter a different name." : validateEntryName(name, taken, kind);
  const noun = kind === "file" ? "file" : "folder";

  return (
    <DialogForm
      title={isRename ? `Rename ${noun}` : `New ${noun}`}
      description={
        props.mode === "rename" ? (
          <>
            Rename <span className="font-medium text-foreground">{props.currentName}</span>. Its place in the project
            stays the same.
          </>
        ) : (
          <>
            Created empty in <span className="font-medium text-foreground">{props.parentName}</span>.
          </>
        )
      }
      submitLabel={isRename ? "Rename" : `Create ${noun}`}
      onSubmit={() => {
        if (error) {
          setShowErrors(true);
          return;
        }
        setFailure(null);
        onSubmit(name.trim()).catch((reason: unknown) => {
          setFailure(entryFailureMessage(toAppError(reason), name.trim()));
          setShowErrors(true);
        });
      }}
    >
      <TextInputField
        label={`${kind === "file" ? "File" : "Folder"} name`}
        value={name}
        onChange={(value) => {
          setName(value);
          setFailure(null);
        }}
        placeholder={kind === "file" ? "index.ts" : "components"}
        errorMessage={failure ?? (showErrors ? error : null)}
        autoFocus
        selectOnFocus={isRename}
        isRequired
      />
    </DialogForm>
  );
}
