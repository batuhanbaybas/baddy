import {
  closeReferencePanel,
  findReferences,
  hoverTooltips,
  jumpToDefinition,
  serverDiagnostics,
  type LSPClientExtension,
} from "@codemirror/lsp-client";
import { EditorView, keymap } from "@codemirror/view";

export type LspKeys = {
  /** Keys (CodeMirror notation) for "go to definition" and "find references". */
  definition: string;
  references: string;
};

/** Cmd/Ctrl + click on a symbol goes to its definition, as in other editors. */
function definitionOnClick() {
  return EditorView.domEventHandlers({
    mousedown(event, view) {
      if (event.button !== 0 || !(event.metaKey || event.ctrlKey)) return false;
      const position = view.posAtCoords({ x: event.clientX, y: event.clientY });
      if (position === null) return false;
      event.preventDefault();
      view.dispatch({ selection: { anchor: position } });
      return jumpToDefinition(view);
    },
  });
}

/**
 * What baddy uses from a language server while reading code: hover information, errors and warnings in the
 * code, go to definition and find references. Completion, rename and formatting are left out on purpose: the
 * editor is for reviewing, not for writing.
 */
export function reviewExtensions(keys: LspKeys): (LSPClientExtension | ReturnType<typeof hoverTooltips>)[] {
  return [
    hoverTooltips(),
    serverDiagnostics(),
    {
      editorExtension: [
        keymap.of([
          { key: keys.definition, run: jumpToDefinition },
          { key: keys.references, run: findReferences },
          { key: "Escape", run: closeReferencePanel },
        ]),
        definitionOnClick(),
      ],
    },
  ];
}
