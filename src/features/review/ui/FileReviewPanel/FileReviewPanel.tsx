import { FileDiff } from "lucide-react";
import { EmptyState, Panel } from "@/shared/ui";

export type FileReviewPanelProps = {
  /** Path of the changed file, relative to the workspace root. */
  filePath: string;
};

/** Center pane when a changed file is open: its diff and line comments. Placeholder until the diff view exists. */
export function FileReviewPanel({ filePath }: FileReviewPanelProps) {
  return (
    <Panel title={filePath}>
      <EmptyState
        icon={<FileDiff aria-hidden />}
        title="Diff view"
        description="The changes in this file and your line comments will appear here."
      />
    </Panel>
  );
}
