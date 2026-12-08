import { useState } from "react";
import { useWorkspaceActions, useWorkspaces } from "@/features/workspace/model/store";
import {
  NAME_MAX_LENGTH,
  suggestWorkspaceName,
  validateName,
  type Project,
} from "@/features/workspace/model/workspaces";
import { DialogForm, TextInputField } from "@/shared/ui";

/** "New workspace" step: a task inside a project, with an automatic name the user can keep or replace. */
export function NewWorkspaceForm({ project }: { project: Project }) {
  const existingNames = useWorkspaces()
    .filter((workspace) => workspace.projectId === project.id)
    .map((workspace) => workspace.name);
  const { addWorkspace, closeDialog } = useWorkspaceActions();
  // Suggested once per opening (the form remounts for every new dialog step).
  const [name, setName] = useState(() => suggestWorkspaceName(existingNames));
  const [showErrors, setShowErrors] = useState(false);

  const error = validateName(name, existingNames, "workspace");

  return (
    <DialogForm
      title="New workspace"
      description={
        <>
          One task in <span className="font-medium text-foreground">{project.name}</span>. Keep the suggested name or
          type your own.
        </>
      }
      submitLabel="Create workspace"
      onSubmit={() => {
        if (error) {
          setShowErrors(true);
          return;
        }
        addWorkspace(project.id, name);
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
