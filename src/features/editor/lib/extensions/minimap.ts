import { getChunks } from "@codemirror/merge";
import { language } from "@codemirror/language";
import type { Extension, Text } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { showMinimap } from "@replit/codemirror-minimap";
import { annotationLines, annotationsField, type AnnotationLines } from "@/features/editor/lib/extensions/annotations";

/** How a line differs from the file's previous version. */
export type LineChange = "changed" | "removed";

/** The part of a diff chunk that says where it sits in the edited document. */
export type ChunkRange = { fromB: number; toB: number };

/**
 * Which lines of the edited document a diff touches. Lines that were added or changed are `changed`;
 * where lines were only deleted, the line the deletion sits above is `removed`.
 */
export function changedLines(doc: Text, chunks: readonly ChunkRange[]): Map<number, LineChange> {
  const lines = new Map<number, LineChange>();
  for (const chunk of chunks) {
    const from = Math.min(chunk.fromB, doc.length);
    if (chunk.toB > chunk.fromB) {
      // `toB` is one past the chunk's last line break (and may point past the end of the document).
      const first = doc.lineAt(from).number;
      const last = doc.lineAt(Math.min(chunk.toB - 1, doc.length)).number;
      for (let line = first; line <= last; line += 1) lines.set(line, "changed");
    } else {
      const line = doc.lineAt(from).number;
      if (!lines.has(line)) lines.set(line, "removed");
    }
  }
  return lines;
}

/** Every line that a comment (or comment draft) covers. */
export function commentedLines(ranges: Iterable<AnnotationLines>): Set<number> {
  const lines = new Set<number>();
  for (const { fromLine, toLine } of ranges) {
    for (let line = Math.min(fromLine, toLine); line <= Math.max(fromLine, toLine); line += 1) lines.add(line);
  }
  return lines;
}

export type MinimapColors = { changed: string; removed: string; comment: string };

/** The minimap's marker columns: the diff first, then the comments. Each maps a line number to a color. */
export function minimapGutters(
  changes: ReadonlyMap<number, LineChange>,
  comments: ReadonlySet<number>,
  colors: MinimapColors,
): Record<number, string>[] {
  const diff: Record<number, string> = {};
  for (const [line, change] of changes) diff[line] = change === "changed" ? colors.changed : colors.removed;
  const commented: Record<number, string> = {};
  for (const line of comments) commented[line] = colors.comment;
  return [diff, commented];
}

/**
 * The minimap draws on a canvas, which cannot read CSS variables, so the tokens are resolved against the
 * editor's element (the accent is set on a wrapping `Theme`, not on the root).
 */
function resolveColors(element: Element): MinimapColors {
  const style = getComputedStyle(element);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return {
    changed: token("--diff-added-foreground"),
    removed: token("--diff-removed-foreground"),
    comment: token("--primary"),
  };
}

/**
 * A scaled-down overview of the file on the right edge, with markers for the agent's changes and the
 * review's comments, so the reader sees where the changes are and jumps to one by clicking it.
 * Drawing follows the document; nothing here edits it.
 */
export function minimap(): Extension {
  // Set when the minimap is created for a view; until then (the very first state) no markers are drawn.
  let host: Element | null = null;

  return [
    // The language loads after the file opens; depending on it makes the minimap read the syntax colors again
    // (otherwise it keeps drawing the unstyled, plain-colored text it drew first).
    showMinimap.compute(["doc", annotationsField, language], (state) => ({
      create: (view: EditorView) => {
        host = view.dom;
        return { dom: document.createElement("div") };
      },
      displayText: "blocks",
      showOverlay: "always",
      gutters:
        host === null
          ? []
          : minimapGutters(
              changedLines(state.doc, getChunks(state)?.chunks ?? []),
              commentedLines(annotationLines(state).values()),
              resolveColors(host),
            ),
    })),
    EditorView.theme({
      ".cm-minimap-gutter": { borderLeft: "1px solid var(--border)", backgroundColor: "var(--editor)" },
    }),
  ];
}
