import { FileDiff } from "lucide-react";
import { EmptyState, Panel } from "@/shared/ui";

/** Right pane: files the agent changed in the active workspace. Placeholder until diffs are loaded. */
export function ChangedFilesPanel() {
  return (
    <Panel title="Changed files" surface="sidebar">
      <EmptyState
        icon={<FileDiff aria-hidden />}
        title="No changes yet"
        description="Files the agent changes will show up here."
      />
    </Panel>
  );
}
