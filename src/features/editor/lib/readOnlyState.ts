import { defaultKeymap } from "@codemirror/commands";
import { bracketMatching, foldGutter, foldKeymap, indentOnInput } from "@codemirror/language";
import { Compartment, EditorState, type Extension } from "@codemirror/state";
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  keymap,
  lineNumbers,
} from "@codemirror/view";
import { editorTheme } from "@/features/editor/lib/theme";

/** Holds the file's language, so it can be swapped in once its parser has loaded. */
export const languageCompartment = new Compartment();

/**
 * A read-only document: selectable and keyboard-navigable (so lines can be commented later),
 * but the text cannot change. Editing will come with an explicit save flow.
 */
export function createReadOnlyState(text: string, language: Extension = []): EditorState {
  return EditorState.create({
    doc: text,
    extensions: [
      EditorState.readOnly.of(true),
      lineNumbers(),
      highlightActiveLineGutter(),
      highlightSpecialChars(),
      foldGutter(),
      drawSelection(),
      indentOnInput(),
      bracketMatching(),
      highlightActiveLine(),
      keymap.of([...defaultKeymap, ...foldKeymap]),
      EditorView.contentAttributes.of({ "aria-readonly": "true" }),
      editorTheme(),
      languageCompartment.of(language),
    ],
  });
}
