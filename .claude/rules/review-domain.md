---
paths:
  - "src/features/review/**"
  - "src/shared/types/**"
  - "src-tauri/src/commands/review.rs"
---

# Review domain rules

This is the heart of the product. A bug here loses the user's feedback.

## Model
Source of truth for the TS shapes: `src/shared/types/review.ts`.
- **ReviewSession**: one review round in a workspace (`id`, `workspaceRoot`, `baseRef`, `createdAt`, `comments`).
- **Comment**: `id`, `filePath` (relative to the workspace), `side` (`"old" | "new"`), `anchor`, `body` (markdown), `kind` (`"issue" | "question" | "suggestion" | "praise"`), `status` (`"open" | "resolved" | "outdated"`), `createdAt`.
- **Anchor**: `startLine`, `endLine` (1-based, inclusive), plus `lineText` (the content of those lines) and `contextBefore`/`contextAfter` (2-3 lines). A line number alone is never enough.
- A **suggestion** comment carries the proposed new code in `suggestedCode` (discriminated by `kind`).

## Anchor re-matching
- When a file changes (the agent ran another round, the user edited it), **never delete** comments. First check whether `lineText` still matches at the same line number; otherwise search for the closest position using `lineText` + context; if nothing is found, mark the comment `outdated` and show it to the user.
- This logic is written as a pure function and tested: `features/review/lib/anchor.ts` (`createAnchor`, `resolveAnchor`) and `lib/placeComments.ts` (which comments of a file are placed and which are outdated).
- Comments are re-anchored when the user saves a file (their current, edit-tracked lines become the new anchor). Outdated comments are listed above the file with the code they were about, and can only be removed by the user.

## Persistence
- **Current state:** comments live in a store per workspace (`features/review/model/comments.ts`); `useReviewPersistence` (wired in the workbench route) loads the active workspace's file when it becomes active and saves it ~300 ms after every change (and when leaving the workspace). Nothing is written until the load succeeded, so an unreadable file is never replaced by an empty one; failures show as a notice. The session id is the workspace id, `baseRef` is `"HEAD"`. `lib/reviewFile.ts` validates what was read (`parseReviewFile`: a damaged comment is dropped, the others are kept) and pins the shape written (`toReviewFile`).
- Review data is written inside the workspace to `.baddy/reviews/<sessionId>.json` (so the agent can read it too). The format is versioned: `{ "version": 1, ... }`.
- When the schema changes, bump the version and write a migration that reads the old version.
- Writes are atomic: write to a temporary file first, then rename.

## Export to the agent
- Current: `features/export/lib/feedbackPrompt.ts` (`formatFeedbackPrompt`) turns a workspace's open comments into one markdown prompt (files and lines in order; each comment with a fenced copy of its code, plus a label for non-issue kinds and the suggested code). Its exact output is pinned in `feedbackPrompt.test.ts`. The `FeedbackBar` above the agent input copies it (Rust `copy_to_clipboard`) or adds it to the agent draft (`shortcuts.addFeedbackToMessage`); nothing is sent to the agent.
- Export produces a markdown prompt that can be pasted straight into the agent: file path, line range, relevant code snippet, the comment and (if any) the suggested code.
- Only `open` comments are exported; `resolved` ones are excluded.
- If you change the export format, pin the sample output in a test (snapshot).
