import type { BaseState } from "@/features/review/lib/fileContentState";

export type DiffBase = {
  /** Text to compare the file with, or `null` when no diff can be shown. */
  original: string | null;
  /** Why the diff is missing, when the user should know. */
  notice: string | null;
};

/** What the editor compares a file with, given its last-commit version. */
export function diffBaseFor(base: BaseState): DiffBase {
  switch (base.kind) {
    case "text":
      return { original: base.text, notice: null };
    case "none":
      // Not a git repository: there is no earlier version, and nothing is wrong.
      return { original: null, notice: null };
    case "binary":
      return { original: null, notice: "Changes can't be shown: the last committed version is not a text file." };
    case "tooLarge":
      return { original: null, notice: "Changes can't be shown: the last committed version is too large." };
    case "error":
      return { original: null, notice: `Changes could not be loaded: ${base.message}` };
  }
}
