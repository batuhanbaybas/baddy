import { useState } from "react";
import { validateEntryName, type EntryKind } from "@/features/workspace/lib/entries";
import { DialogForm, TextInputField } from "@/shared/ui";

export type NewEntryFormProps = {
  kind: EntryKind;
  /** Where it will be created, as shown to the user (the folder's name, or the project's). */
  parentName: string;
  /** Names already in that folder, so a taken name is caught before anything is sent. */
  siblings: readonly string[];
  /** Creates the entry; rejects with the reason (e.g. the name was taken meanwhile). */
  onCreate: (name: string) => Promise<void>;
};

/** "New file" / "New folder": one name field in a dialog. Remounts for every opening, so it starts empty. */
export function NewEntryForm({ kind, parentName, siblings, onCreate }: NewEntryFormProps) {
  const [name, setName] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const error = validateEntryName(name, siblings, kind);

  return (
    <DialogForm
      title={kind === "file" ? "New file" : "New folder"}
      description={
        <>
          Created empty in <span className="font-medium text-foreground">{parentName}</span>.
        </>
      }
      submitLabel={kind === "file" ? "Create file" : "Create folder"}
      onSubmit={() => {
        if (error) {
          setShowErrors(true);
          return;
        }
        setFailure(null);
        onCreate(name.trim()).catch((reason: unknown) => {
          setFailure(reason instanceof Error ? reason.message : "Could not create it.");
          setShowErrors(true);
        });
      }}
    >
      <TextInputField
        label={kind === "file" ? "File name" : "Folder name"}
        value={name}
        onChange={(value) => {
          setName(value);
          setFailure(null);
        }}
        placeholder={kind === "file" ? "index.ts" : "components"}
        errorMessage={failure ?? (showErrors ? error : null)}
        autoFocus
        isRequired
      />
    </DialogForm>
  );
}
