/** Review domain tipleri — kurallar: .claude/rules/review-domain.md */

export type DiffSide = "old" | "new";

export type CommentKind = "issue" | "question" | "suggestion" | "praise";

export type CommentStatus = "open" | "resolved" | "outdated";

/** Yorumu satır numarası yerine içerik ve bağlamla konumlayan anchor. */
export type Anchor = {
  /** 1 tabanlı, dahil */
  startLine: number;
  /** 1 tabanlı, dahil */
  endLine: number;
  lineText: string;
  contextBefore: string[];
  contextAfter: string[];
};

type CommentBase = {
  id: string;
  /** workspace köküne göre relatif yol */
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

/** `.baddy/reviews/<id>.json` dosya formatı */
export type ReviewFileV1 = {
  version: 1;
  session: ReviewSession;
};
