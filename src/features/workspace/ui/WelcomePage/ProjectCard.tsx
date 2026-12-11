import { FolderMinus, GitBranch, Plus } from "lucide-react";
import { initialOf } from "@/features/workspace/lib/initial";
import { workspaceCountLabel, type RecentProject } from "@/features/workspace/lib/welcome";
import { ActionMenu, Button } from "@/shared/ui";

export type ProjectCardProps = {
  entry: RecentProject;
  onOpen: () => void;
  onNewWorkspace: () => void;
  onRemove: () => void;
};

/** One project on the welcome screen: press the card to continue where the user left off. */
export function ProjectCard({ entry, onOpen, onNewWorkspace, onRemove }: ProjectCardProps) {
  const { project, workspaceCount } = entry;
  const branch = project.folder?.branch ?? null;
  return (
    <div className="group relative rounded-xl border bg-card transition-colors hover:border-ring/60 hover:bg-accent/40">
      <Button
        variant="ghost"
        className="h-auto w-full min-w-0 justify-start gap-4 rounded-xl p-4 pr-12 hover:bg-transparent"
        onPress={onOpen}
      >
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-lg font-semibold text-primary-foreground"
        >
          {initialOf(project.name)}
        </span>
        <span className="flex min-w-0 flex-col items-start gap-1 text-left">
          <span className="max-w-full truncate text-base font-semibold">{project.name}</span>
          {project.folder && (
            <span className="max-w-full truncate text-xs font-normal text-muted-foreground">{project.folder.path}</span>
          )}
          <span className="flex items-center gap-2 pt-0.5 text-xs font-normal text-muted-foreground">
            {branch !== null && (
              <span className="flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-foreground">
                <GitBranch aria-hidden className="size-3" />
                {branch}
              </span>
            )}
            <span>{workspaceCountLabel(workspaceCount)}</span>
          </span>
        </span>
      </Button>
      <ActionMenu
        label={`Actions for ${project.name}`}
        className="absolute top-3 right-3 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
        actions={[
          { id: "new", label: "New workspace", icon: <Plus aria-hidden />, onAction: onNewWorkspace },
          {
            id: "remove",
            label: "Remove from list",
            icon: <FolderMinus aria-hidden />,
            variant: "destructive",
            onAction: onRemove,
          },
        ]}
      />
    </div>
  );
}
