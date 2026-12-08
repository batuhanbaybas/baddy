import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { bracketMatching, foldGutter, foldKeymap, indentOnInput } from "@codemirror/language";
import { Compartment, EditorState, type Extension } from "@codemirror/state";
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  keymap,
} from "@codemirror/view";
import { editorTheme } from "@/features/editor/lib/theme";

/** Holds the file's language, so it can be swapped in once its parser has loaded. */
export const languageCompartment = new Compartment();

/** The line ending to keep when saving: CRLF if the file uses it, so editing never rewrites line endings. */
export function lineSeparatorFor(text: string): "\r\n" | "\n" {
  return text.includes("\r\n") ? "\r\n" : "\n";
}

/** The document as it should be saved, with the file's own line endings (`doc.toString()` always uses LF). */
export function documentText(state: EditorState): string {
  return state.sliceDoc();
}

/**
 * An editable document with undo history, bracket helpers and the baddy theme. `extensions` come first,
 * so their keymaps (save, comment) win over the defaults. Nothing here writes to disk.
 */
export function createEditorState(text: string, extensions: Extension = []): EditorState {
  return EditorState.create({
    doc: text,
    extensions: [
      extensions,
      EditorState.lineSeparator.of(lineSeparatorFor(text)),
      highlightActiveLineGutter(),
      highlightSpecialChars(),
      history(),
      foldGutter(),
      drawSelection(),
      indentOnInput(),
      bracketMatching(),
      closeBrackets(),
      highlightActiveLine(),
      // Panes are narrow and readers are not the code's authors: wrap instead of scrolling sideways
      // (this also keeps comment boxes inside the visible width).
      EditorView.lineWrapping,
      keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, ...foldKeymap, indentWithTab]),
      editorTheme(),
      languageCompartment.of([]),
    ],
  });
}
