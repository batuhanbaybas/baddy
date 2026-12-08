import { FileQuestion, FileWarning, LoaderCircle } from "lucide-react";
import { CodeViewer } from "@/features/editor";
import { formatBytes } from "@/features/review/lib/formatBytes";
import { useFileContent } from "@/features/review/model/useFileContent";
import { EmptyState, Panel } from "@/shared/ui";

export type FileReviewPanelProps = {
  /** Absolute path of the project folder the file belongs to. */
  projectPath: string;
  /** Path of the file, relative to the project root. */
  filePath: string;
};

/**
 * Center pane when a file is open. Shows any file read-only for now; the agent's changes (diff) and
 * line comments will be layered on top of this view.
 */
export function FileReviewPanel(props: FileReviewPanelProps) {
  return (
    <Panel title={props.filePath} titleStyle="path">
      <FileBody key={`${props.projectPath}\u0000${props.filePath}`} {...props} />
    </Panel>
  );
}

function FileBody({ projectPath, filePath }: FileReviewPanelProps) {
  const state = useFileContent(projectPath, filePath);

  if (state.status === "loading") {
    return <EmptyState icon={<LoaderCircle className="animate-spin" aria-hidden />} title="Opening file…" />;
  }
  if (state.status === "error") {
    return (
      <EmptyState
        icon={<FileWarning aria-hidden />}
        title="This file could not be opened"
        description={state.message}
      />
    );
  }

  const { content } = state;
  switch (content.kind) {
    case "text":
      return <CodeViewer path={content.path} text={content.text} label={`Contents of ${content.path}`} />;
    case "binary":
      return (
        <EmptyState
          icon={<FileQuestion aria-hidden />}
          title="This file can't be shown"
          description={`It is not a text file (${formatBytes(content.size)}), for example an image or an archive.`}
        />
      );
    case "tooLarge":
      return (
        <EmptyState
          icon={<FileWarning aria-hidden />}
          title="This file is too large to show"
          description={`It is ${formatBytes(content.size)}; files up to ${formatBytes(content.limit)} can be opened.`}
        />
      );
  }
}
