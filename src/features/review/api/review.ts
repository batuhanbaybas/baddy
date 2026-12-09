import { call } from "@/lib/tauri";
import type { ReviewFileV1 } from "@/shared/types";

/** The saved review of a workspace (`unknown` until `parseReviewFile` checked it); `null` if it has none yet. */
export function loadReview(projectPath: string, sessionId: string): Promise<unknown> {
  return call<unknown>("load_review", { projectPath, sessionId });
}

/** Writes the review to `<project>/.baddy/reviews/<sessionId>.json`. */
export function saveReview(projectPath: string, sessionId: string, review: ReviewFileV1): Promise<null> {
  return call<null>("save_review", { projectPath, sessionId, review });
}
