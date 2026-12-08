import type { Anchor } from "@/shared/types";

/** Lines of context stored on each side of an anchor. */
export const ANCHOR_CONTEXT_LINES = 2;

export type LineRange = { startLine: number; endLine: number };

/** Splits a document into lines the way the editor numbers them. */
export function splitLines(text: string): string[] {
  return text.split(/\r\n|\r|\n/);
}

/** Anchors lines `startLine`–`endLine` (1-based, inclusive) by their text and the lines around them. */
export function createAnchor(lines: readonly string[], startLine: number, endLine: number): Anchor {
  const start = Math.max(1, Math.min(startLine, endLine));
  const end = Math.min(lines.length, Math.max(startLine, endLine));
  return {
    startLine: start,
    endLine: end,
    lineText: lines.slice(start - 1, end).join("\n"),
    contextBefore: lines.slice(Math.max(0, start - 1 - ANCHOR_CONTEXT_LINES), start - 1),
    contextAfter: lines.slice(end, end + ANCHOR_CONTEXT_LINES),
  };
}

function textAt(lines: readonly string[], start: number, length: number): string {
  return lines.slice(start - 1, start - 1 + length).join("\n");
}

/** How many context lines still sit next to a match (nearest lines compared first). */
function contextScore(lines: readonly string[], anchor: Anchor, start: number, length: number): number {
  let score = 0;
  anchor.contextBefore.forEach((line, index) => {
    const distance = anchor.contextBefore.length - index;
    if (lines[start - 1 - distance] === line) score += 1;
  });
  anchor.contextAfter.forEach((line, index) => {
    if (lines[start - 1 + length + index] === line) score += 1;
  });
  return score;
}

/**
 * Finds where an anchor's lines are now. Same place if the text is unchanged there; otherwise the match
 * with the most surrounding context, then the one closest to the old position. `null` means the lines
 * are gone and the comment is outdated (it must be kept and shown, never deleted).
 */
export function resolveAnchor(lines: readonly string[], anchor: Anchor): LineRange | null {
  const length = anchor.endLine - anchor.startLine + 1;
  if (textAt(lines, anchor.startLine, length) === anchor.lineText && anchor.endLine <= lines.length) {
    return { startLine: anchor.startLine, endLine: anchor.endLine };
  }

  let best: { start: number; score: number; distance: number } | null = null;
  for (let start = 1; start + length - 1 <= lines.length; start += 1) {
    if (textAt(lines, start, length) !== anchor.lineText) continue;
    const candidate = {
      start,
      score: contextScore(lines, anchor, start, length),
      distance: Math.abs(start - anchor.startLine),
    };
    if (
      !best ||
      candidate.score > best.score ||
      (candidate.score === best.score && candidate.distance < best.distance)
    ) {
      best = candidate;
    }
  }
  return best && { startLine: best.start, endLine: best.start + length - 1 };
}

/** "Line 4" or "Lines 4–6", as shown on comments. */
export function lineRangeLabel({ startLine, endLine }: LineRange): string {
  return startLine === endLine ? `Line ${String(startLine)}` : `Lines ${String(startLine)}–${String(endLine)}`;
}
