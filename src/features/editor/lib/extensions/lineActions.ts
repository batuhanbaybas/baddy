import { Prec, type EditorState, type Extension } from "@codemirror/state";
import { keymap, lineNumbers } from "@codemirror/view";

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

/**
 * Line numbers that start a comment when clicked, and a key (e.g. `Mod-Enter`) that does the same for the
 * selected lines. `request` is read on every use, so the host can swap the handler without rebuilding.
 */
export function lineActions(key: string, request: { readonly current: LineRequest }): Extension {
  return [
    lineNumbers({
      domEventHandlers: {
        mousedown(view, line) {
          const number = view.state.doc.lineAt(line.from).number;
          request.current(number, number);
          return true;
        },
      },
    }),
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
