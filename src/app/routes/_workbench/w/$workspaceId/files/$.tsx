import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { FolderX } from "lucide-react";
import { useLanguageServerExtension } from "@/features/lsp";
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
  return <OpenFile workspaceId={workspaceId} projectPath={folder.path} filePath={filePath} />;
}

function OpenFile({
  workspaceId,
  projectPath,
  filePath,
}: {
  workspaceId: string;
  projectPath: string;
  filePath: string;
}) {
  const navigate = useNavigate();
  // Language help (hover, errors, go to definition) from a server the user turned on in Settings, if any.
  const languageServer = useLanguageServerExtension({
    projectPath,
    path: filePath,
    keys: { definition: shortcuts.goToDefinition.key, references: shortcuts.findReferences.key },
    onOpenFile: (path) => {
      void navigate({ to: "/w/$workspaceId/files/$", params: { workspaceId, _splat: path } });
    },
  });
  return (
    <FileReviewPanel
      workspaceId={workspaceId}
      projectPath={projectPath}
      filePath={filePath}
      saveKey={shortcuts.saveFile.key}
      commentKey={shortcuts.addComment.key}
      nextChangeKey={shortcuts.nextChange.key}
      previousChangeKey={shortcuts.previousChange.key}
      headerActions={<ReviewedButton workspaceId={workspaceId} projectPath={projectPath} path={filePath} />}
      languageServer={languageServer}
    />
  );
}
