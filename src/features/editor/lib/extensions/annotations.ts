import { RangeSetBuilder, StateEffect, StateField, type EditorState, type Extension } from "@codemirror/state";
import { Decoration, EditorView, WidgetType, type DecorationSet } from "@codemirror/view";

/** Something attached to a line range (a comment, a comment draft), shown in a box under its last line. */
export type EditorAnnotation = { id: string; fromLine: number; toLine: number };

export type AnnotationLines = { fromLine: number; toLine: number };

export type AnnotationHost = {
  /** Called with the (empty) box element of an annotation, to render into it (e.g. a React portal). */
  mount: (id: string, element: HTMLElement) => void;
  unmount: (id: string, element: HTMLElement) => void;
};

/** Doc positions of each annotation's first and last line start; they move with edits. */
type Placed = { id: string; from: number; to: number };

/**
 * Replaces the shown annotations. Ids that are already shown keep their current (edit-tracked)
 * position; only new ids are placed at the given lines, so a stale line number never moves a box back.
 */
export const setAnnotations = StateEffect.define<readonly EditorAnnotation[]>();

class AnnotationWidget extends WidgetType {
  private observer: ResizeObserver | null = null;

  constructor(
    readonly id: string,
    private readonly host: AnnotationHost,
  ) {
    super();
  }

  override eq(other: AnnotationWidget): boolean {
    return other.id === this.id;
  }

  override toDOM(view: EditorView): HTMLElement {
    const element = document.createElement("div");
    element.className = "cm-baddy-annotation";
    element.dataset.annotationId = this.id;
    // The box's content changes size (typing, a thread growing); the editor must re-measure its lines.
    this.observer = new ResizeObserver(() => {
      view.requestMeasure();
    });
    this.observer.observe(element);
    this.host.mount(this.id, element);
    return element;
  }

  override destroy(element: HTMLElement): void {
    this.observer?.disconnect();
    this.host.unmount(this.id, element);
  }

  // Clicks and keys inside the box (a text field, buttons) belong to the box, not the editor.
  override ignoreEvent(): boolean {
    return true;
  }
}

function lineStart(state: EditorState, line: number): number {
  return state.doc.line(Math.min(Math.max(line, 1), state.doc.lines)).from;
}

function place(state: EditorState, current: readonly Placed[], next: readonly EditorAnnotation[]): Placed[] {
  const byId = new Map(current.map((placed) => [placed.id, placed]));
  return next.map(
    (annotation) =>
      byId.get(annotation.id) ?? {
        id: annotation.id,
        from: lineStart(state, Math.min(annotation.fromLine, annotation.toLine)),
        to: lineStart(state, Math.max(annotation.fromLine, annotation.toLine)),
      },
  );
}

/** The current line range of every shown annotation (after any edits since it was placed). */
export function annotationLines(state: EditorState): Map<string, AnnotationLines> {
  const field = state.field(annotationsField, false);
  const result = new Map<string, AnnotationLines>();
  for (const placed of field ?? []) {
    result.set(placed.id, {
      fromLine: state.doc.lineAt(placed.from).number,
      toLine: state.doc.lineAt(placed.to).number,
    });
  }
  return result;
}

/** Where the annotations are; other extensions depend on it to follow comments (e.g. the minimap). */
export const annotationsField = StateField.define<readonly Placed[]>({
  create: () => [],
  update(placed, transaction) {
    let next = transaction.docChanged
      ? placed.map((item) => ({
          ...item,
          from: transaction.changes.mapPos(item.from, 1),
          to: transaction.changes.mapPos(item.to, 1),
        }))
      : placed;
    for (const effect of transaction.effects) {
      if (effect.is(setAnnotations)) next = place(transaction.state, next, effect.value);
    }
    return next;
  },
});

/**
 * Boxes under annotated lines (rendered by the host) and a tint on the lines they belong to.
 * Block widgets must come from a state field, so decorations are derived from `annotationsField`.
 */
export function annotations(host: AnnotationHost): Extension {
  const widgets = new Map<string, AnnotationWidget>();
  function widgetFor(id: string): AnnotationWidget {
    let widget = widgets.get(id);
    if (!widget) {
      widget = new AnnotationWidget(id, host);
      widgets.set(id, widget);
    }
    return widget;
  }

  const decorations = EditorView.decorations.compute([annotationsField, "doc"], (state): DecorationSet => {
    const placed = state.field(annotationsField);
    const ranges: { from: number; value: Decoration }[] = [];
    const tinted = new Set<number>();
    for (const item of placed) {
      const first = state.doc.lineAt(item.from).number;
      const last = state.doc.lineAt(item.to).number;
      for (let line = first; line <= last; line += 1) {
        if (tinted.has(line)) continue;
        tinted.add(line);
        ranges.push({ from: state.doc.line(line).from, value: Decoration.line({ class: "cm-baddy-annotated" }) });
      }
      ranges.push({
        from: state.doc.line(last).to,
        value: Decoration.widget({ widget: widgetFor(item.id), block: true, side: 1 }),
      });
    }
    // Forget widgets of annotations that are gone.
    for (const id of widgets.keys()) if (!placed.some((item) => item.id === id)) widgets.delete(id);
    // RangeSetBuilder needs ranges sorted by position, line decorations before widgets at a line end.
    ranges.sort((a, b) => a.from - b.from || a.value.startSide - b.value.startSide);
    const builder = new RangeSetBuilder<Decoration>();
    for (const range of ranges) builder.add(range.from, range.from, range.value);
    return builder.finish();
  });

  return [
    annotationsField,
    decorations,
    EditorView.baseTheme({
      ".cm-baddy-annotated": { backgroundColor: "color-mix(in oklch, var(--editor-selection) 45%, transparent)" },
      ".cm-baddy-annotation": { padding: "6px 12px 8px", whiteSpace: "normal", cursor: "auto" },
    }),
  ];
}
