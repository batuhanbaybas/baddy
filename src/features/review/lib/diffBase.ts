import type { BaseState } from "@/features/review/lib/fileContentState";

export type DiffBase = {
  /** Text to compare the file with, or `null` when no diff can be shown. */
  original: string | null;
  /** Why the diff is missing, when the user should know. */
  notice: string | null;
  /** Git ignores the file: its changes are shown for review only, in a neutral color. */
  isLocalOnly: boolean;
};

/** What the editor compares a file with, given its last-commit version. */
export function diffBaseFor(base: BaseState): DiffBase {
  switch (base.kind) {
    case "text":
      return { original: base.text, notice: null, isLocalOnly: false };
    case "ignored":
      return {
        original: "",
        notice: "Ignored by git: this file is not committed or pushed. Its lines are marked in gray, for review only.",
        isLocalOnly: true,
      };
    case "none":
      // Not a git repository: there is no earlier version, and nothing is wrong.
      return { original: null, notice: null, isLocalOnly: false };
    case "binary":
      return {
        original: null,
        notice: "Changes can't be shown: the last committed version is not a text file.",
        isLocalOnly: false,
      };
    case "tooLarge":
      return {
        original: null,
        notice: "Changes can't be shown: the last committed version is too large.",
        isLocalOnly: false,
      };
    case "error":
      return { original: null, notice: `Changes could not be loaded: ${base.message}`, isLocalOnly: false };
  }
}
