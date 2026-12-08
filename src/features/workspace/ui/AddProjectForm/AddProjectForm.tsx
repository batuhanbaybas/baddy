import { useState, useTransition } from "react";
import { CloudDownload, FolderGit2, Rocket } from "lucide-react";
import { pickProjectFolder } from "@/features/workspace/api/projects";
import { useProjects, useWorkspaceActions } from "@/features/workspace/model/store";
import {
  NAME_MAX_LENGTH,
  validateName,
  validateProjectFolder,
  type ProjectSource,
} from "@/features/workspace/model/workspaces";
import { isDesktopApp, toAppError } from "@/lib/tauri";
import type { LocalProject } from "@/shared/types";
import { DialogForm, FolderPickerField, OptionCardGroup, TextInputField, type OptionCard } from "@/shared/ui";

const sourceOptions: readonly OptionCard<ProjectSource>[] = [
  {
    id: "local",
    title: "Open project",
    description: "Use a repository that is already on this computer.",
    icon: <FolderGit2 aria-hidden />,
  },
  {
    id: "github",
    title: "Open GitHub project",
    description: "Clone a repository from GitHub.",
    icon: <CloudDownload aria-hidden />,
  },
  {
    id: "quickStart",
    title: "Quick start",
    description: "Start a new, empty project.",
    icon: <Rocket aria-hidden />,
  },
];

const notConnectedYet: Record<Exclude<ProjectSource, "local">, string> = {
  github: "Cloning from GitHub is not connected yet; for now the project is added by name.",
  quickStart: "Creating the repository is not connected yet; for now the project is added by name.",
};

/** Describes a picked folder for the user: its git branch and remote, if any. */
function folderSummary(folder: LocalProject): string | null {
  if (!folder.isGitRepo) return null;
  const parts = [folder.branch ? `Git repository on ${folder.branch}` : "Git repository", folder.remoteUrl];
  return parts.filter(Boolean).join(" · ");
}

/** "Add project" step: pick the source (and, for "Open project", the folder) and name the project. */
export function AddProjectForm() {
  const projects = useProjects();
  const { addProject, openNewWorkspace } = useWorkspaceActions();
  const [source, setSource] = useState<ProjectSource>("local");
  const [folder, setFolder] = useState<LocalProject | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);
  const [isPicking, startPicking] = useTransition();
  const [name, setName] = useState("");
  const [isNameEdited, setIsNameEdited] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const nameError = validateName(
    name,
    projects.map((project) => project.name),
    "project",
  );
  const folderError = validateProjectFolder(source, folder, projects);

  function chooseFolder() {
    setPickError(null);
    if (!isDesktopApp()) {
      setPickError("Choosing a folder only works in the desktop app.");
      return;
    }
    startPicking(async () => {
      try {
        const picked = await pickProjectFolder();
        if (!picked) return; // cancelled
        startPicking(() => {
          setFolder(picked);
          // Name the project after its folder until the user types their own name.
          if (!isNameEdited) setName(picked.name);
        });
      } catch (error: unknown) {
        startPicking(() => {
          setPickError(toAppError(error).message);
        });
      }
    });
  }

  return (
    <DialogForm
      title="Add project"
      description="A project is one codebase. You create workspaces inside it, one per task."
      submitLabel="Add project"
      onSubmit={() => {
        if (nameError ?? folderError) {
          setShowErrors(true);
          return;
        }
        // Like Conductor, adding a project goes straight on to its first workspace (same dialog, next step).
        openNewWorkspace(addProject(name, source, source === "local" ? folder : null));
      }}
    >
      <OptionCardGroup label="Source" options={sourceOptions} value={source} onChange={setSource} />
      {source === "local" && (
        <FolderPickerField
          label="Folder"
          path={folder?.path ?? null}
          onChoose={chooseFolder}
          isPending={isPicking}
          description={folder ? folderSummary(folder) : null}
          warning={
            folder && !folder.isGitRepo
              ? "This folder is not a git repository. Workspaces will need git to give each task its own branch."
              : null
          }
          errorMessage={pickError ?? (showErrors ? folderError : null)}
        />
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
        {...(source === "local" ? {} : { description: notConnectedYet[source] })}
        errorMessage={showErrors ? nameError : null}
        autoFocus={source !== "local"}
        isRequired
      />
    </DialogForm>
  );
}
