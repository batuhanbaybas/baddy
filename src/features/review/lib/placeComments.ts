import type { Comment } from "@/shared/types";
import { resolveAnchor, type LineRange } from "@/features/review/lib/anchor";

export type PlacedComments = {
  /** Comments whose lines were found, with where they are. */
  placed: { comment: Comment; lines: LineRange }[];
  /** Comments whose lines are gone: kept and listed, never dropped. */
  outdated: Comment[];
};

/**
 * Places a file's open comments on its lines. `known` holds positions already decided in this session
 * (e.g. comments added while the text was being edited), which win over re-matching the disk text.
 */
export function placeComments(
  comments: readonly Comment[],
  filePath: string,
  lines: readonly string[],
  known: ReadonlyMap<string, LineRange>,
): PlacedComments {
  const result: PlacedComments = { placed: [], outdated: [] };
  for (const comment of comments) {
    if (comment.filePath !== filePath || comment.status === "resolved") continue;
    const range = known.get(comment.id) ?? resolveAnchor(lines, comment.anchor);
    if (range) result.placed.push({ comment, lines: range });
    else result.outdated.push(comment);
  }
  return result;
}
