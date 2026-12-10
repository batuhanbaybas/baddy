import { createFileRoute } from "@tanstack/react-router";
import { FolderX } from "lucide-react";
import { FileReviewPanel } from "@/features/review";
import { ReviewedButton, useWorkspaceProject } from "@/features/workspace";
import { shortcuts } from "@/app/shortcuts";
import { EmptyState, Panel } from "@/shared/ui";

/**
 * `/w/<workspaceId>/files/<path>` — one file of a workspace's project. The path is a splat because
 * project-relative paths contain slashes; the workspace says which project folder it is read from.
 */
export const Route = createFileRoute("/_workbench/w/$workspaceId/files/$")({
  component: WorkspaceFileRoute,
});

function WorkspaceFileRoute() {
  const { workspaceId, _splat: filePath = "" } = Route.useParams();
  const folder = useWorkspaceProject(workspaceId)?.folder;

  if (!folder) {
    return (
      <Panel title={filePath} titleStyle="path">
        <EmptyState
          icon={<FolderX aria-hidden />}
          title="This file is not available"
          description="Its workspace was deleted or has no local folder. Open a file from the Files tab."
        />
      </Panel>
    );
  }
  return (
    <FileReviewPanel
      workspaceId={workspaceId}
      projectPath={folder.path}
      filePath={filePath}
      saveKey={shortcuts.saveFile.key}
      commentKey={shortcuts.addComment.key}
      nextChangeKey={shortcuts.nextChange.key}
      previousChangeKey={shortcuts.previousChange.key}
      headerActions={<ReviewedButton workspaceId={workspaceId} projectPath={folder.path} path={filePath} />}
    />
  );
}
