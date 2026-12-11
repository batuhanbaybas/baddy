import { useState } from "react";
import { validateBranchName } from "@/features/workspace/lib/branches";
import { DialogForm, TextInputField } from "@/shared/ui";

export type NewBranchFormProps = {
  current: string;
  existing: readonly string[];
  /** Resolves `true` when the branch was created. */
  onCreate: (name: string) => Promise<boolean>;
  onClose: () => void;
};

/** "New branch": one name field. The branch starts at the current commit and is switched to at once. */
export function NewBranchForm({ current, existing, onCreate, onClose }: NewBranchFormProps) {
  const [name, setName] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const error = validateBranchName(name, existing);

  return (
    <DialogForm
      title="New branch"
      description={
        <>
          Starts from <span className="font-medium text-foreground">{current}</span> as it is now, and switches to it.
          Changes you have not committed come along.
        </>
      }
      submitLabel="Create branch"
      onSubmit={() => {
        if (error) {
          setShowErrors(true);
          return;
        }
        void onCreate(name.trim()).then((created) => {
          if (created) onClose();
        });
      }}
    >
      <TextInputField
        label="Branch name"
        value={name}
        onChange={setName}
        errorMessage={showErrors ? error : null}
        autoFocus
        isRequired
      />
    </DialogForm>
  );
}
