import type { Comment } from "@/shared/types";

/** Comments that go to the agent: open ones only (resolved ones are done). */
export function exportableComments(comments: readonly Comment[]): Comment[] {
  return comments.filter((comment) => comment.status === "open");
}

/** A code fence longer than any backtick run in `code`, so the code can never close it early. */
export function fenceFor(code: string): string {
  const longestRun = Math.max(0, ...(code.match(/`+/g) ?? []).map((run) => run.length));
  return "`".repeat(Math.max(3, longestRun + 1));
}

/** The fence's language hint: the file extension (`tsx`, `rs`...), or none. */
export function languageHint(filePath: string): string {
  const name = filePath.slice(filePath.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  if (dot <= 0) return "";
  const extension = name.slice(dot + 1).toLowerCase();
  return /^[a-z0-9]+$/.test(extension) ? extension : "";
}

function codeBlock(code: string, language: string): string {
  const fence = fenceFor(code);
  return `${fence}${language}\n${code}\n${fence}`;
}

function linesHeading({ startLine, endLine }: Comment["anchor"]): string {
  return startLine === endLine ? `Line ${String(startLine)}` : `Lines ${String(startLine)}-${String(endLine)}`;
}

const kindLabels: Readonly<Record<Comment["kind"], string | null>> = {
  issue: null,
  question: "Question",
  suggestion: "Suggestion",
  praise: "Keep this",
};

function formatComment(comment: Comment): string {
  const language = languageHint(comment.filePath);
  const label = kindLabels[comment.kind];
  const parts = [
    `### ${linesHeading(comment.anchor)}`,
    codeBlock(comment.anchor.lineText, language),
    label ? `**${label}:** ${comment.body.trim()}` : comment.body.trim(),
  ];
  if (comment.kind === "suggestion") parts.push("Suggested code:", codeBlock(comment.suggestedCode, language));
  return parts.join("\n\n");
}

/**
 * The review as a markdown prompt to paste into the agent: open comments grouped by file (files and
 * lines in order), each with the code it is about. Returns `""` when there is nothing to send.
 */
export function formatFeedbackPrompt(comments: readonly Comment[]): string {
  const open = exportableComments(comments);
  if (open.length === 0) return "";

  const byFile = new Map<string, Comment[]>();
  for (const comment of open) byFile.set(comment.filePath, [...(byFile.get(comment.filePath) ?? []), comment]);
  const files = [...byFile.keys()].sort((a, b) => a.localeCompare(b));

  const sections = files.map((filePath) => {
    const fileComments = [...(byFile.get(filePath) ?? [])].sort(
      (a, b) => a.anchor.startLine - b.anchor.startLine || a.anchor.endLine - b.anchor.endLine,
    );
    return [`## ${filePath}`, ...fileComments.map(formatComment)].join("\n\n");
  });

  const intro =
    open.length === 1
      ? "I reviewed your changes and left 1 comment. Please address it."
      : `I reviewed your changes and left ${String(open.length)} comments. Please address each of them.`;
  return (
    [
      intro,
      "Each comment quotes the code it is about; if the line numbers have shifted, find the code by its text.",
      ...sections,
    ].join("\n\n") + "\n"
  );
}
