import type { FileChange } from "@/shared/types";

/** A project-relative path split for display: the file name, and its folder ("" at the root). */
export function splitPath(path: string): { name: string; folder: string } {
  const slash = path.lastIndexOf("/");
  return slash === -1 ? { name: path, folder: "" } : { name: path.slice(slash + 1), folder: path.slice(0, slash) };
}

/** Totals for the changes header, e.g. "3 files · +12 −4". */
export function changeTotals(files: readonly FileChange[]): { files: number; additions: number; deletions: number } {
  return files.reduce(
    (totals, file) => ({
      files: totals.files + 1,
      additions: totals.additions + file.additions,
      deletions: totals.deletions + file.deletions,
    }),
    { files: 0, additions: 0, deletions: 0 },
  );
}

const statusLabels: Readonly<Record<FileChange["status"], string>> = {
  added: "Added",
  modified: "Changed",
  deleted: "Deleted",
  renamed: "Renamed",
};

/** Plain words for a change, for screen readers and tooltips (e.g. "Renamed from src/a.ts, +3 −1"). */
export function describeChange(file: FileChange): string {
  const status = file.status === "renamed" && file.oldPath ? `Renamed from ${file.oldPath}` : statusLabels[file.status];
  if (file.isBinary) return `${status}, binary file`;
  return `${status}, ${String(file.additions)} added and ${String(file.deletions)} removed lines`;
}
