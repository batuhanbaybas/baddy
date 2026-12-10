import { useState } from "react";
import { normalizeName, NAME_MAX_LENGTH, validateName, type Workspace } from "@/features/workspace/model/workspaces";
import { useWorkspaceActions, useWorkspaces } from "@/features/workspace/model/store";
import { DialogForm, TextInputField } from "@/shared/ui";

/** "Rename workspace": one name field that starts with the current name selected. Only the label changes. */
export function RenameWorkspaceForm({ workspace }: { workspace: Workspace }) {
  const siblings = useWorkspaces()
    .filter((other) => other.projectId === workspace.projectId && other.id !== workspace.id)
    .map((other) => other.name);
  const { renameWorkspace, closeDialog } = useWorkspaceActions();
  const [name, setName] = useState(workspace.name);
  const [showErrors, setShowErrors] = useState(false);

  const error =
    normalizeName(name) === workspace.name ? "Enter a different name." : validateName(name, siblings, "workspace");

  return (
    <DialogForm
      title="Rename workspace"
      description={
        <>
          Rename <span className="font-medium text-foreground">{workspace.name}</span>. Its files and changes stay as
          they are.
        </>
      }
      submitLabel="Rename"
      onSubmit={() => {
        if (error) {
          setShowErrors(true);
          return;
        }
        renameWorkspace(workspace.id, name);
        closeDialog();
      }}
    >
      <TextInputField
        label="Workspace name"
        value={name}
        onChange={setName}
        maxLength={NAME_MAX_LENGTH}
        errorMessage={showErrors ? error : null}
        autoFocus
        selectOnFocus
        isRequired
      />
    </DialogForm>
  );
}
