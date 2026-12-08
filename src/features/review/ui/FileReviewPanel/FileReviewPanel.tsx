import { useState } from "react";
import { FileQuestion, FileWarning, LoaderCircle } from "lucide-react";
import { formatBytes } from "@/features/review/lib/formatBytes";
import { useFileContent } from "@/features/review/model/useFileContent";
import { FileEditor } from "@/features/review/ui/FileEditor";
import { EmptyState, Panel } from "@/shared/ui";

export type FileReviewPanelProps = {
  workspaceId: string;
  /** Absolute path of the project folder the file belongs to. */
  projectPath: string;
  /** Path of the file, relative to the project root. */
  filePath: string;
  /** Keys (CodeMirror notation) for saving and for commenting on the selected lines. */
  saveKey: string;
  commentKey: string;
};

/**
 * Center pane when a file is open: the file to read, edit (saved only on request) and comment on for
 * the agent. The agent's changes (diff) will be layered on top of this view.
 */
export function FileReviewPanel(props: FileReviewPanelProps) {
  // Bumped to read the file from disk again (e.g. after it changed underneath an edit).
  const [reloads, setReloads] = useState(0);
  return (
    <FileBody
      key={`${props.projectPath}\u0000${props.filePath}\u0000${String(reloads)}`}
      {...props}
      onReload={() => {
        setReloads((count) => count + 1);
      }}
    />
  );
}

function FileBody({
  workspaceId,
  projectPath,
  filePath,
  saveKey,
  commentKey,
  onReload,
}: FileReviewPanelProps & { onReload: () => void }) {
  const state = useFileContent(projectPath, filePath);

  if (state.status === "loaded" && state.content.kind === "text") {
    const { content } = state;
    return (
      <FileEditor
        workspaceId={workspaceId}
        projectPath={projectPath}
        path={content.path}
        text={content.text}
        version={content.version}
        onReload={onReload}
        saveKey={saveKey}
        commentKey={commentKey}
      />
    );
  }

  return (
    <Panel title={filePath} titleStyle="path">
      {state.status === "loading" && (
        <EmptyState icon={<LoaderCircle className="animate-spin" aria-hidden />} title="Opening file…" />
      )}
      {state.status === "error" && (
        <EmptyState
          icon={<FileWarning aria-hidden />}
          title="This file could not be opened"
          description={state.message}
        />
      )}
      {state.status === "loaded" && state.content.kind === "binary" && (
        <EmptyState
          icon={<FileQuestion aria-hidden />}
          title="This file can't be shown"
          description={`It is not a text file (${formatBytes(state.content.size)}), for example an image or an archive.`}
        />
      )}
      {state.status === "loaded" && state.content.kind === "tooLarge" && (
        <EmptyState
          icon={<FileWarning aria-hidden />}
          title="This file is too large to show"
          description={`It is ${formatBytes(state.content.size)}; files up to ${formatBytes(state.content.limit)} can be opened.`}
        />
      )}
    </Panel>
  );
}
