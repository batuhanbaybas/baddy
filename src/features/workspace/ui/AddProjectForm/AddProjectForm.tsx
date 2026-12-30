import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { pickProjectFolder } from "@/features/workspace/api/projects";
import { validateRepoUrl } from "@/features/workspace/lib/clone";
import { useCloneProject } from "@/features/workspace/model/useCloneProject";
import { folderSummary, sourceOptions } from "@/features/workspace/ui/AddProjectForm/sourceOptions";
import { CloneFields } from "@/features/workspace/ui/AddProjectForm/CloneFields";
import { openProject } from "@/features/workspace/model/projectWindow";
import { useProjects, useWorkspaceActions } from "@/features/workspace/model/store";
import {
  NAME_MAX_LENGTH,
  validateName,
  validateProjectFolder,
  type ProjectSource,
} from "@/features/workspace/model/workspaces";
import { isDesktopApp } from "@/lib/tauri";
import type { LocalProject } from "@/shared/types";
import { DialogForm, FolderPickerField, OptionCardGroup, TextInputField } from "@/shared/ui";

/** "Add project" step: pick the source (and, for "Open project", the folder) and name the project. */
type AddProjectFormProps = {
  /** When set, only this way of adding is offered (no source cards). */
  fixedSource: ProjectSource | null;
};

export function AddProjectForm({ fixedSource }: AddProjectFormProps) {
  const projects = useProjects();
  const { addProject } = useWorkspaceActions();
  const [source, setSource] = useState<ProjectSource>(fixedSource ?? "local");
  const [folder, setFolder] = useState<LocalProject | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);
  const pick = useMutation({
    mutationFn: pickProjectFolder,
    onSuccess: (picked) => {
      if (!picked) return; // cancelled
      setFolder(picked);
      // Name the project after its folder until the user types their own name.
      if (!isNameEdited) setName(picked.name);
    },
    onError: (error) => {
      setPickError(error.message);
    },
  });
  const { pickDestination, clone } = useCloneProject();
  const [url, setUrl] = useState("");
  const [destination, setDestination] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [isNameEdited, setIsNameEdited] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const nameError = validateName(
    name,
    projects.map((project) => project.name),
    "project",
  );
  const folderError = validateProjectFolder(source, folder, projects);

  const urlError = source === "github" ? validateRepoUrl(url) : null;
  const destinationError = source === "github" && destination === null ? "Choose where to save the repository." : null;

  function chooseDestination() {
    pickDestination.mutate(undefined, {
      onSuccess: (picked) => {
        if (picked !== null) setDestination(picked);
      },
    });
  }

  function submitClone() {
    if (clone.isPending) return;
    if (nameError ?? urlError ?? destinationError ?? null) {
      setShowErrors(true);
      return;
    }
    if (destination === null) return;
    clone.mutate(
      { url, destination },
      {
        onSuccess: (project) => {
          void openProject(addProject(name, "github", project));
        },
      },
    );
  }

  function chooseFolder() {
    setPickError(null);
    if (!isDesktopApp()) {
      setPickError("Choosing a folder only works in the desktop app.");
      return;
    }
    pick.mutate();
  }

  return (
    <DialogForm
      title={fixedSource === "github" ? "Clone a repository" : fixedSource === "local" ? "Open project" : "Add project"}
      description="A project is one codebase. You create workspaces inside it, one per task."
      submitLabel={fixedSource === "github" ? "Clone" : fixedSource === "local" ? "Open" : "Add project"}
      onSubmit={() => {
        if (source === "github") {
          submitClone();
          return;
        }
        if (nameError ?? folderError) {
          setShowErrors(true);
          return;
        }
        // Like Conductor, adding a project goes straight on to its first workspace (same dialog, next step).
        void openProject(addProject(name, source, folder));
      }}
    >
      {fixedSource === null && (
        <OptionCardGroup label="Source" options={sourceOptions} value={source} onChange={setSource} />
      )}
      {source === "local" && (
        <FolderPickerField
          label="Folder"
          path={folder?.path ?? null}
          onChoose={chooseFolder}
          isPending={pick.isPending}
          description={folder ? folderSummary(folder) : null}
          warning={
            folder && !folder.isGitRepo
              ? "This folder is not a git repository. Workspaces will need git to give each task its own branch."
              : null
          }
          errorMessage={pickError ?? (showErrors ? folderError : null)}
        />
      )}
      {source === "github" && (
        <CloneFields
          url={url}
          onUrlChange={(value, suggestedName) => {
            setUrl(value);
            if (!isNameEdited && suggestedName !== null) setName(suggestedName);
          }}
          destination={destination}
          onChooseDestination={chooseDestination}
          isChoosing={pickDestination.isPending}
          isCloning={clone.isPending}
          urlError={showErrors ? urlError : null}
          destinationError={pickDestination.error?.message ?? (showErrors ? destinationError : null)}
        />
      )}
      {clone.error && (
        <p role="alert" className="text-sm text-destructive">
          {clone.error.message}
        </p>
      )}
      <TextInputField
        label="Project name"
        placeholder="e.g. Landing page"
        value={name}
        onChange={(value) => {
          setName(value);
          setIsNameEdited(true);
        }}
        maxLength={NAME_MAX_LENGTH}
        errorMessage={showErrors ? nameError : null}
        isRequired
      />
    </DialogForm>
  );
}
