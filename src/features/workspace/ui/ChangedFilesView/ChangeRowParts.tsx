import type { ReactNode } from "react";
import { FileMinus, FilePen, FilePlus, FileSymlink } from "lucide-react";
import { describeChange } from "@/features/workspace/lib/changes";
import type { ChangeStatus, FileChange } from "@/shared/types";

// Each status has its own icon, so color is never the only signal.
const statusIcons: Readonly<Record<ChangeStatus, ReactNode>> = {
  added: <FilePlus aria-hidden className="!text-diff-added-foreground" />,
  modified: <FilePen aria-hidden />,
  deleted: <FileMinus aria-hidden className="!text-diff-removed-foreground" />,
  renamed: <FileSymlink aria-hidden />,
};

export function LineCounts({ file }: { file: FileChange }) {
  if (file.isBinary)
    return <span className="text-xs text-muted-foreground">binary</span>;
  return (
    <span aria-hidden className="flex gap-1.5 font-mono text-xs tabular-nums">
      {file.additions > 0 && (
        <span className="text-diff-added-foreground">+{file.additions}</span>
      )}
      {file.deletions > 0 && (
        <span className="text-diff-removed-foreground">−{file.deletions}</span>
      )}
    </span>
  );
}

/** The row's leading icon: one per status, with the change described for screen readers and as a tooltip. */
export function ChangeStatusIcon({ file }: { file: FileChange }) {
  return (
    <span title={describeChange(file)} className="flex">
      {statusIcons[file.status]}
      <span className="sr-only">{describeChange(file)}</span>
    </span>
  );
}

/** One row of the changes list. `isStaged` is part of the item because a row only re-renders when its item changes. */
export type ChangeRowItem = {
  id: string;
  label: string;
  detail: string;
  file: FileChange;
  isStaged: boolean;
};
