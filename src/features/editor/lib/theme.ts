import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import type { Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";

// Colors come from the `--editor-*` and `--syntax-*` tokens in global.css, so light/dark and the
// accent color apply without rebuilding the editor.
const chrome = EditorView.theme({
  "&": {
    height: "100%",
    backgroundColor: "var(--editor)",
    color: "var(--editor-foreground)",
    fontSize: "var(--editor-font-size, 13px)",
  },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": {
    fontFamily: "var(--font-mono)",
    lineHeight: "1.6",
  },
  ".cm-content": { caretColor: "var(--editor-cursor)", paddingBlock: "8px" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--editor-cursor)" },
  "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
    { backgroundColor: "var(--editor-selection)" },
  ".cm-activeLine": { backgroundColor: "var(--editor-line-active)" },
  ".cm-gutters": {
    backgroundColor: "var(--editor-gutter)",
    color: "var(--editor-gutter-foreground)",
    border: "none",
  },
  ".cm-activeLineGutter": { backgroundColor: "var(--editor-line-active)" },
  ".cm-lineNumbers .cm-gutterElement": { paddingInline: "12px 8px" },
  // The "+" that starts a comment: only the hovered line shows it.
  ".cm-comment-gutter .cm-gutterElement": { cursor: "pointer", paddingInline: "6px 0" },
  ".cm-comment-add": {
    display: "inline-block",
    width: "16px",
    textAlign: "center",
    lineHeight: "1.3",
    fontWeight: "600",
    borderRadius: "4px",
    backgroundColor: "var(--primary)",
    color: "var(--primary-foreground)",
    opacity: "0",
  },
  ".cm-comment-gutter .cm-gutterElement:hover .cm-comment-add": { opacity: "1" },
  ".cm-foldPlaceholder": {
    backgroundColor: "var(--editor-line-active)",
    border: "none",
    color: "var(--editor-gutter-foreground)",
  },
});

const highlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.modifier, tags.controlKeyword, tags.operatorKeyword], color: "var(--syntax-keyword)" },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: "var(--syntax-string)" },
  { tag: [tags.number, tags.bool, tags.null], color: "var(--syntax-number)" },
  {
    tag: [tags.comment, tags.lineComment, tags.blockComment, tags.docComment],
    color: "var(--syntax-comment)",
    fontStyle: "italic",
  },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: "var(--syntax-function)" },
  { tag: [tags.typeName, tags.className, tags.namespace], color: "var(--syntax-type)" },
  {
    tag: [tags.constant(tags.variableName), tags.standard(tags.variableName), tags.atom],
    color: "var(--syntax-constant)",
  },
  { tag: [tags.operator, tags.derefOperator], color: "var(--syntax-operator)" },
  { tag: [tags.punctuation, tags.bracket, tags.separator], color: "var(--syntax-punctuation)" },
  { tag: [tags.tagName, tags.heading], color: "var(--syntax-tag)", fontWeight: "600" },
  { tag: [tags.attributeName, tags.propertyName], color: "var(--syntax-attribute)" },
  { tag: tags.link, textDecoration: "underline" },
  { tag: tags.emphasis, fontStyle: "italic" },
  { tag: tags.strong, fontWeight: "600" },
]);

/** baddy's editor look: chrome + syntax colors, both driven by CSS tokens. */
export function editorTheme(): Extension {
  return [chrome, syntaxHighlighting(highlight)];
}
