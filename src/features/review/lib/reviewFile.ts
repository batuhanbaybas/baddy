/**
 * The review file of a workspace, `.baddy/reviews/<workspaceId>.json` (`ReviewFileV1`; Rust keeps the
 * comments as opaque JSON, so their shape is checked here). A comment that does not match is dropped
 * with the rest kept: one damaged entry must not cost the user all their feedback.
 */

import type { Anchor, Comment, CommentKind, CommentStatus, DiffSide, ReviewFileV1 } from "@/shared/types";

type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isLine(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1;
}

function parseAnchor(value: unknown): Anchor | null {
  if (!isObject(value)) return null;
  const { startLine, endLine, lineText, contextBefore, contextAfter } = value;
  if (!isLine(startLine) || !isLine(endLine) || endLine < startLine || !isString(lineText)) return null;
  const isLines = (lines: unknown): lines is string[] => Array.isArray(lines) && lines.every(isString);
  if (!isLines(contextBefore) || !isLines(contextAfter)) return null;
  return { startLine, endLine, lineText, contextBefore, contextAfter };
}

const SIDES: readonly DiffSide[] = ["old", "new"];
const STATUSES: readonly CommentStatus[] = ["open", "resolved", "outdated"];
const KINDS: readonly CommentKind[] = ["issue", "question", "suggestion", "praise"];

/** The comment in `value`, or `null` when it is not a well-formed comment. */
export function parseComment(value: unknown): Comment | null {
  if (!isObject(value)) return null;
  const { id, filePath, side, anchor, body, kind, status, createdAt } = value;
  const knownSide = SIDES.find((candidate) => candidate === side);
  const knownStatus = STATUSES.find((candidate) => candidate === status);
  const knownKind = KINDS.find((candidate) => candidate === kind);
  const parsedAnchor = parseAnchor(anchor);
  if (!isString(id) || !isString(filePath) || !isString(body) || !isString(createdAt)) return null;
  if (knownSide === undefined || knownStatus === undefined || knownKind === undefined || parsedAnchor === null) {
    return null;
  }
  const base = { id, filePath, side: knownSide, anchor: parsedAnchor, body, status: knownStatus, createdAt };
  if (knownKind !== "suggestion") return { ...base, kind: knownKind };
  const suggestedCode = value.suggestedCode;
  return isString(suggestedCode) ? { ...base, kind: "suggestion", suggestedCode } : null;
}

export type LoadedReview = {
  comments: Comment[];
  /** When the review was first saved, kept so later saves do not change it. */
  createdAt: string;
};

/** The comments of a loaded review file, or `null` when there is no (usable) file. */
export function parseReviewFile(value: unknown): LoadedReview | null {
  if (!isObject(value) || value.version !== 1) return null;
  const session = value.session;
  if (!isObject(session) || !isString(session.createdAt) || !Array.isArray(session.comments)) return null;
  const entries: unknown[] = session.comments;
  const comments = entries.flatMap((entry) => {
    const comment = parseComment(entry);
    return comment === null ? [] : [comment];
  });
  return { comments, createdAt: session.createdAt };
}

export function toReviewFile(
  workspaceId: string,
  projectPath: string,
  comments: readonly Comment[],
  createdAt: string,
): ReviewFileV1 {
  return {
    version: 1,
    session: { id: workspaceId, workspaceRoot: projectPath, baseRef: "HEAD", createdAt, comments: [...comments] },
  };
}

/**
 * Comments after loading: the saved ones plus any added while the file was being read (same id → the
 * in-memory one, which may be newer).
 */
export function mergeLoaded(saved: readonly Comment[], inMemory: readonly Comment[]): Comment[] {
  const ids = new Set(inMemory.map((comment) => comment.id));
  return [...saved.filter((comment) => !ids.has(comment.id)), ...inMemory];
}
