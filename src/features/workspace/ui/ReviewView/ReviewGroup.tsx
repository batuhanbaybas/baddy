import type { ReactNode } from "react";
import type { ReviewState } from "@/features/workspace/lib/reviewed";
import { ChangeStatusIcon, LineCounts } from "@/features/workspace/ui/ChangedFilesView/ChangeRowParts";
import { ReviewToggle } from "@/features/workspace/ui/ReviewView/ReviewToggle";
import type { FileChange } from "@/shared/types";
import { SelectableList } from "@/shared/ui";

/** One row of the review list. `state` is part of the item because a row only re-renders when its item changes. */
export type ReviewRowItem = {
  id: string;
  label: string;
  detail: string;
  file: FileChange;
  state: ReviewState;
};

export type ReviewGroupProps = {
  label: string;
  items: readonly ReviewRowItem[];
  currentFilePath: string | null;
  onOpenFile: (path: string) => void;
  onToggle: (file: FileChange, isReviewed: boolean) => void;
  /** The group's header (title, count and its bulk action). */
  header: ReactNode;
};

/** A list of changed files with a "reviewed" switch each; files changed again since are flagged. */
export function ReviewGroup({ label, items, currentFilePath, onOpenFile, onToggle, header }: ReviewGroupProps) {
  return (
    <section aria-label={label} className="mx-2 mt-2">
      {header}
      <SelectableList
        label={label}
        items={items}
        selectedId={currentFilePath}
        onSelect={onOpenFile}
        className="pt-0"
        renderIcon={(item) => <ChangeStatusIcon file={item.file} />}
        renderEnd={(item) => (
          <span className="flex items-center gap-1">
            {item.state === "updated" && (
              <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-medium text-accent-foreground">
                Changed again
              </span>
            )}
            <LineCounts file={item.file} />
            <ReviewToggle
              name={item.label}
              isReviewed={item.state === "reviewed"}
              onToggle={() => {
                onToggle(item.file, item.state === "reviewed");
              }}
            />
          </span>
        )}
      />
    </section>
  );
}
