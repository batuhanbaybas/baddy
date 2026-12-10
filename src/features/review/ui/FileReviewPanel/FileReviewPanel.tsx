import { useState, type ReactNode } from "react";
import type { Extension } from "@codemirror/state";
import { useQueryClient } from "@tanstack/react-query";
import { FileMinus, FileQuestion, FileWarning, LoaderCircle } from "lucide-react";
import { queryKeys } from "@/lib/tauri";
import { diffBaseFor } from "@/features/review/lib/diffBase";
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
  /** Keys (CodeMirror notation) for saving, commenting on the selected lines and moving between changes. */
  saveKey: string;
  commentKey: string;
  nextChangeKey: string;
  previousChangeKey: string;
  /** Extra controls next to Save in the header (the host decides, e.g. a "reviewed" switch). */
  headerActions?: ReactNode;
  /** What a language server adds to the editor (hover, errors, go to definition); `null` until one is connected. */
  languageServer?: Extension | null;
};

/**
 * Center pane when a file is open: the file to read, edit (saved only on request) and comment on for
 * the agent, with the changes since the last commit highlighted in place.
 */
export function FileReviewPanel(props: FileReviewPanelProps) {
  // Bumped to read the file from disk again (e.g. after it changed underneath an edit).
  const [reloads, setReloads] = useState(0);
  const queryClient = useQueryClient();
  return (
    <FileBody
      key={`${props.projectPath}\u0000${props.filePath}\u0000${String(reloads)}`}
      {...props}
      onReload={() => {
        // Forget what was read, so the remount below reads the file from disk again.
        queryClient.removeQueries({ queryKey: queryKeys.file(props.projectPath, props.filePath) });
        queryClient.removeQueries({ queryKey: queryKeys.baseFile(props.projectPath, props.filePath) });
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
  nextChangeKey,
  previousChangeKey,
  headerActions,
  languageServer = null,
  onReload,
}: FileReviewPanelProps & { onReload: () => void }) {
  const state = useFileContent(projectPath, filePath);

  if (state.status === "loaded" && state.content.kind === "text") {
    const { content } = state;
    const { original, notice } = diffBaseFor(state.base);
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
        original={original}
        diffNotice={notice}
        nextChangeKey={nextChangeKey}
        previousChangeKey={previousChangeKey}
        headerActions={headerActions}
        languageServer={languageServer}
      />
    );
  }

  return (
    <Panel title={filePath} titleStyle="path">
      {state.status === "loading" && (
        <EmptyState icon={<LoaderCircle className="animate-spin" aria-hidden />} title="Opening file…" />
      )}
      {state.status === "error" && state.error.kind === "notFound" && (
        <EmptyState
          icon={<FileMinus aria-hidden />}
          title="This file was deleted"
          description="It is no longer in the project folder (the agent may have removed it)."
        />
      )}
      {state.status === "error" && state.error.kind !== "notFound" && (
        <EmptyState
          icon={<FileWarning aria-hidden />}
          title="This file could not be opened"
          description={state.error.message}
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
