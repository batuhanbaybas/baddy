import type { FileChange } from "@/shared/types";

/** The confirmation's title and what happens to the file, in plain words (no git terms). */
export function describeRevert(file: FileChange): { title: string; consequence: string } {
  if (file.status === "added") {
    return {
      title: "Remove this new file?",
      consequence: "is new since the last commit, so reverting moves it to the Trash. You can restore it from there.",
    };
  }
  const renamed = file.status === "renamed" && file.oldPath !== null;
  return {
    title: "Revert changes?",
    consequence: renamed
      ? `goes back to its old name and content (${file.oldPath ?? ""}). A copy of what you discard is kept in the project's .baddy/reverted folder.`
      : file.status === "deleted"
        ? "comes back as it was in the last commit."
        : "goes back to how it was in the last commit. A copy of what you discard is kept in the project's .baddy/reverted folder.",
  };
}
