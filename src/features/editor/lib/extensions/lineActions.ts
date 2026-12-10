import { EditorSelection, Prec, type EditorState, type Extension } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import { GutterMarker, gutter, keymap, lineNumbers } from "@codemirror/view";

/** Lines the user asked to act on (1-based, inclusive). */
export type LineRequest = (fromLine: number, toLine: number) => void;

/** The lines covered by the main selection (the cursor's line when nothing is selected). */
export function selectedLines(state: EditorState): { fromLine: number; toLine: number } {
  const { from, to, empty } = state.selection.main;
  const fromLine = state.doc.lineAt(from).number;
  // A selection ending at the very start of a line does not include that line.
  const endLine = state.doc.lineAt(to);
  const toLine = !empty && to === endLine.from && endLine.number > fromLine ? endLine.number - 1 : endLine.number;
  return { fromLine, toLine };
}

/** A selection covering whole lines `fromLine`–`toLine` (either order), so the lines being commented are highlighted. */
export function lineRangeSelection(state: EditorState, fromLine: number, toLine: number): EditorSelection {
  const first = state.doc.line(Math.min(fromLine, toLine));
  const last = state.doc.line(Math.max(fromLine, toLine));
  return EditorSelection.single(first.from, last.to);
}

/** The "+" shown in the margin of the hovered line (CSS reveals it; see `theme.ts`). */
class AddCommentMarker extends GutterMarker {
  override toDOM(): HTMLElement {
    const element = document.createElement("span");
    element.className = "cm-comment-add";
    element.setAttribute("aria-hidden", "true");
    element.textContent = "+";
    return element;
  }
}

const addCommentMarker = new AddCommentMarker();

/**
 * Starts commenting from a press on a line's margin: a plain click asks for that line, dragging up or down
 * asks for the whole range (highlighted while dragging). The request is made when the button is released.
 */
function pressLine(view: EditorView, firstLine: number, request: { readonly current: LineRequest }): void {
  const lineAt = (event: MouseEvent) =>
    view.state.doc.lineAt(view.lineBlockAtHeight(Math.max(0, event.clientY - view.documentTop)).from).number;
  let lastLine = firstLine;
  view.dispatch({ selection: lineRangeSelection(view.state, firstLine, firstLine) });

  const onMove = (event: MouseEvent) => {
    const line = lineAt(event);
    if (line === lastLine) return;
    lastLine = line;
    view.dispatch({ selection: lineRangeSelection(view.state, firstLine, line) });
  };
  const onUp = () => {
    window.removeEventListener("mousemove", onMove);
    window.removeEventListener("mouseup", onUp);
    request.current(Math.min(firstLine, lastLine), Math.max(firstLine, lastLine));
  };
  window.addEventListener("mousemove", onMove);
  window.addEventListener("mouseup", onUp);
}

function pressHandler(request: { readonly current: LineRequest }) {
  return (view: EditorView, line: { from: number }, event: Event): boolean => {
    if (!(event instanceof MouseEvent) || event.button !== 0) return false;
    event.preventDefault();
    pressLine(view, view.state.doc.lineAt(line.from).number, request);
    return true;
  };
}

/**
 * Ways to start a comment: a "+" in the margin of the hovered line, the line numbers (click one line, or
 * drag over several), and a key (e.g. `Mod-Enter`) for the selected lines. `request` is read on every
 * use, so the host can swap the handler without rebuilding.
 */
export function lineActions(key: string, request: { readonly current: LineRequest }): Extension {
  return [
    gutter({
      class: "cm-comment-gutter",
      lineMarker: () => addCommentMarker,
      initialSpacer: () => addCommentMarker,
      domEventHandlers: { mousedown: pressHandler(request) },
    }),
    lineNumbers({ domEventHandlers: { mousedown: pressHandler(request) } }),
    Prec.high(
      keymap.of([
        {
          key,
          run(view) {
            const { fromLine, toLine } = selectedLines(view.state);
            request.current(fromLine, toLine);
            return true;
          },
        },
      ]),
    ),
  ];
}
