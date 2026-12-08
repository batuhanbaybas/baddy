---
paths:
  - "src/features/editor/**"
  - "src/features/review/**"
---

# Editor (CodeMirror 6) rules

## Instance management
- An `EditorView` is created once inside `useEffect` and destroyed with `view.destroy()` on unmount. Never recreate it on every render.
- Do not destroy the view when the file changes; replace the content with `view.setState(EditorState.create(...))` or a transaction.
- Configurable settings (theme, language, readOnly) are managed with a `Compartment` and changed via `reconfigure`.
- React state ↔ editor sync is one-way: the editor owns its document and notifies React via `updateListener`. Never write the whole document into React state on every keystroke.

## Current building blocks
- `CodeEditor` (`ui/CodeEditor`, exported from the feature) is the one editor: one `EditorView` per mount, its document replaced with `view.setState(createEditorState(...))` when the file changes. It is editable but never writes: saving is the host's job (`onSave`, bound to `shortcuts.saveFile`). Read the document through its `ref` handle (`getText`, `getLines`, `getAnnotationLines`, `markSaved`, `focus`); React never mirrors the text.
- Save the text with `documentText(state)` (`state.sliceDoc()`), never `doc.toString()`: the state keeps the file's own line separator (`lineSeparatorFor`), so CRLF files stay CRLF.
- Lines wrap (`EditorView.lineWrapping`): panes are narrow, and it keeps comment boxes inside the visible width.
- `lib/theme.ts` (`editorTheme()`) holds the chrome and `HighlightStyle`; `lib/languages.ts` maps extensions to lazily loaded languages through `languageCompartment`.
- `lib/extensions/annotations.ts`: block boxes under line ranges (comments, a comment draft). Positions live in a `StateField` and move with edits; `setAnnotations` only places ids it has not seen (a stale line number never moves an existing box), so give a draft a new id to move it. The boxes are filled by the host through a React **portal** into the widget element (`AnnotationHost.mount`), which keeps React context (theme, stores) — prefer this over `createRoot`. Widgets return `ignoreEvent() → true`, so typing in a box never reaches the editor.
- `lib/extensions/lineActions.ts`: clicking a line number or the comment key (`shortcuts.addComment`, Mod-Enter) asks to annotate the selected lines (`selectedLines`).
- File contents come from the Rust commands `read_project_file` / `write_project_file` (review feature `api/files.ts`); binary and over-2 MB files arrive as a notice (`FileContent.kind`), never as text.

## Writing extensions
- Every extension lives in `src/features/editor/lib/extensions/<name>.ts` and is exported as a function that returns an `Extension`.
- For comment markers: data via `StateField` + `StateEffect`, gutter markers via `gutter()`, the inline comment box below a line via `Decoration.widget({ block: true })`.
- Line highlighting with `Decoration.line`; range highlighting with `Decoration.mark`.
- If a widget needs to render React, render through a portal from the component that owns the view (see `annotations`); use `createRoot` (unmounted in `WidgetType.destroy()`) only for React that needs no app context.

## Diff view
- Use `@codemirror/merge` for agent changes (`MergeView` side by side or `unifiedMergeView` in a single pane).
- Comments can attach to either the old (`old`) or new (`new`) side; always store which side.

## Syntax highlighting
- Languages come from `@codemirror/lang-*` packages and are **lazy-loaded** by file extension (map in `src/features/editor/lib/languages.ts`).
- Unsupported extension → plain text, not an error.
- Highlight colors are defined with `HighlightStyle` using the `--syntax-*` tokens (keyword, string, number, comment, function, type, constant, operator, punctuation, tag, attribute) from `src/app/styles/global.css`, e.g. `color: "var(--syntax-keyword)"`. Editor chrome uses the `--editor-*` tokens (background, gutter, active line, selection, cursor) and diffs use `--diff-*`. Never hard-code colors in an editor theme.

## Performance
- Files with 10k+ lines must open fine. `ViewPlugin`s that scan the document must only work on `view.visibleRanges`.
