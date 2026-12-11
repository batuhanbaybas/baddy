import { useState } from "react";
import { DialogForm, SelectField } from "@/shared/ui";

export type DeleteBranchFormProps = {
  /** The branches that can be deleted (not the checked-out one); never empty. */
  branches: readonly string[];
  /** Resolves `true` when the branch was deleted. */
  onDelete: (name: string) => Promise<boolean>;
  onClose: () => void;
};

/** "Delete branch": pick a branch and confirm. Git keeps any branch whose commits are on no other branch. */
export function DeleteBranchForm({ branches, onDelete, onClose }: DeleteBranchFormProps) {
  const [name, setName] = useState<string | null>(branches[0] ?? null);

  return (
    <DialogForm
      title="Delete branch"
      description="Only the branch name is removed. Its commits stay when another branch has them; a branch with commits nowhere else is kept, and you are told."
      submitLabel="Delete branch"
      submitVariant="destructive"
      onSubmit={() => {
        if (name === null) return;
        void onDelete(name).then((deleted) => {
          if (deleted) onClose();
        });
      }}
    >
      <SelectField
        label="Branch to delete"
        options={branches.map((branch) => ({ id: branch, label: branch }))}
        value={name}
        onChange={setName}
      />
    </DialogForm>
  );
}
