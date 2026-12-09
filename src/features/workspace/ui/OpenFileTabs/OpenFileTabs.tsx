import { tabLabels } from "@/features/workspace/lib/openFiles";
import { TabStrip } from "@/shared/ui";

export type OpenFileTabsProps = {
  /** Project-relative paths of the open files, in tab order. */
  paths: readonly string[];
  /** The file shown in the editor, or `null` when something else (e.g. the agent panel) is shown. */
  currentPath: string | null;
  onSelect: (path: string) => void;
  onClose: (path: string) => void;
};

/** The files the user has open in this workspace, switchable like editor tabs. */
export function OpenFileTabs({ paths, currentPath, onSelect, onClose }: OpenFileTabsProps) {
  return (
    <TabStrip
      label="Open files"
      items={tabLabels(paths).map(({ path, label }) => ({ id: path, label, title: path }))}
      selectedId={currentPath}
      onSelect={onSelect}
      onClose={onClose}
    />
  );
}
