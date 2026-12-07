/** Review domain types — rules: .claude/rules/review-domain.md */

export type DiffSide = "old" | "new";

export type CommentKind = "issue" | "question" | "suggestion" | "praise";

export type CommentStatus = "open" | "resolved" | "outdated";

/** Anchor that locates a comment by content and context rather than by line number. */
export type Anchor = {
  /** 1-based, inclusive */
  startLine: number;
  /** 1-based, inclusive */
  endLine: number;
  lineText: string;
  contextBefore: string[];
  contextAfter: string[];
};

type CommentBase = {
  id: string;
  /** path relative to the workspace root */
  filePath: string;
  side: DiffSide;
  anchor: Anchor;
  /** markdown */
  body: string;
  status: CommentStatus;
  createdAt: string;
};

export type Comment =
  | (CommentBase & { kind: "issue" | "question" | "praise" })
  | (CommentBase & { kind: "suggestion"; suggestedCode: string });

export type ReviewSession = {
  id: string;
  workspaceRoot: string;
  baseRef: string;
  createdAt: string;
  comments: Comment[];
};

/** File format of `.baddy/reviews/<id>.json` */
export type ReviewFileV1 = {
  version: 1;
  session: ReviewSession;
};
