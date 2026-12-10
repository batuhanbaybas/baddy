import { CloudDownload, FolderGit2, Rocket } from "lucide-react";
import type { ProjectSource } from "@/features/workspace/model/workspaces";
import type { LocalProject } from "@/shared/types";
import type { OptionCard } from "@/shared/ui";

export const sourceOptions: readonly OptionCard<ProjectSource>[] = [
  {
    id: "local",
    title: "Open project",
    description: "Use a repository that is already on this computer.",
    icon: <FolderGit2 aria-hidden />,
  },
  {
    id: "github",
    title: "Clone a repository",
    description: "Download a repository from GitHub or any git address.",
    icon: <CloudDownload aria-hidden />,
  },
  {
    id: "quickStart",
    title: "Quick start",
    description: "Start a new, empty project.",
    icon: <Rocket aria-hidden />,
  },
];

export const quickStartNote = "Creating the repository is not connected yet; for now the project is added by name.";

/** Describes a picked folder for the user: its git branch and remote, if any. */
export function folderSummary(folder: LocalProject): string | null {
  if (!folder.isGitRepo) return null;
  const parts = [folder.branch ? `Git repository on ${folder.branch}` : "Git repository", folder.remoteUrl];
  return parts.filter(Boolean).join(" · ");
}
