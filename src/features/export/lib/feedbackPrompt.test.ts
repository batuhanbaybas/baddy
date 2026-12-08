import { describe, expect, it } from "vitest";
import type { Comment } from "@/shared/types";
import { exportableComments, fenceFor, formatFeedbackPrompt, languageHint } from "./feedbackPrompt";

type PlainComment = Extract<Comment, { kind: "issue" | "question" | "praise" }>;

function comment(overrides: Partial<PlainComment> & Pick<PlainComment, "id" | "filePath">): PlainComment {
  return {
    side: "new",
    anchor: { startLine: 1, endLine: 1, lineText: "code", contextBefore: [], contextAfter: [] },
    body: "Fix this.",
    kind: "issue",
    status: "open",
    createdAt: "2026-12-08T10:00:00.000Z",
    ...overrides,
  };
}

describe("formatFeedbackPrompt", () => {
  it("pins the prompt format: files and lines in order, with the code each comment is about", () => {
    const prompt = formatFeedbackPrompt([
      comment({
        id: "b",
        filePath: "src/main.tsx",
        anchor: {
          startLine: 4,
          endLine: 5,
          lineText: "  const tripled = count * 3;\n  return <h1>{tripled}</h1>;",
          contextBefore: [],
          contextAfter: [],
        },
        body: "  Why triple? It should double.  ",
      }),
      comment({
        id: "a",
        filePath: "src/main.tsx",
        anchor: {
          startLine: 1,
          endLine: 1,
          lineText: 'import { StrictMode } from "react";',
          contextBefore: [],
          contextAfter: [],
        },
        body: "Unused import.",
        kind: "question",
      }),
      {
        ...comment({
          id: "c",
          filePath: "README.md",
          anchor: { startLine: 2, endLine: 2, lineText: "Run `yarn dev`.", contextBefore: [], contextAfter: [] },
          body: "Use the desktop command.",
        }),
        kind: "suggestion",
        suggestedCode: "Run `yarn tauri dev`.",
      },
      comment({ id: "d", filePath: "src/done.ts", status: "resolved" }),
    ]);

    expect(prompt).toBe(`I reviewed your changes and left 3 comments. Please address each of them.

Each comment quotes the code it is about; if the line numbers have shifted, find the code by its text.

## README.md

### Line 2

\`\`\`md
Run \`yarn dev\`.
\`\`\`

**Suggestion:** Use the desktop command.

Suggested code:

\`\`\`md
Run \`yarn tauri dev\`.
\`\`\`

## src/main.tsx

### Line 1

\`\`\`tsx
import { StrictMode } from "react";
\`\`\`

**Question:** Unused import.

### Lines 4-5

\`\`\`tsx
  const tripled = count * 3;
  return <h1>{tripled}</h1>;
\`\`\`

Why triple? It should double.
`);
  });

  it("uses the singular for one comment and returns nothing without open comments", () => {
    expect(formatFeedbackPrompt([comment({ id: "a", filePath: "a.ts" })])).toMatch(
      /^I reviewed your changes and left 1 comment\. Please address it\./,
    );
    expect(formatFeedbackPrompt([])).toBe("");
    expect(formatFeedbackPrompt([comment({ id: "a", filePath: "a.ts", status: "resolved" })])).toBe("");
  });
});

describe("exportableComments", () => {
  it("keeps open comments only", () => {
    const open = comment({ id: "a", filePath: "a.ts" });
    expect(exportableComments([open, comment({ id: "b", filePath: "a.ts", status: "resolved" })])).toEqual([open]);
  });
});

describe("fenceFor", () => {
  it("is longer than any backtick run in the code", () => {
    expect(fenceFor("plain")).toBe("```");
    expect(fenceFor("a ``` b")).toBe("````");
  });
});

describe("languageHint", () => {
  it("uses the file extension", () => {
    expect(languageHint("src/App.TSX")).toBe("tsx");
    expect(languageHint("Makefile")).toBe("");
    expect(languageHint(".gitignore")).toBe("");
    expect(languageHint("dir.v2/file")).toBe("");
  });
});
