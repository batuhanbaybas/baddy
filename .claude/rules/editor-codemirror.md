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
- `CodeViewer` (`ui/CodeViewer`, exported from the feature) is the read-only viewer: one `EditorView` per mount, its document replaced with `view.setState(createReadOnlyState(...))` when the file changes. Read-only means `EditorState.readOnly` (text cannot change) while selection and keyboard navigation still work, so lines can be commented.
- `lib/theme.ts` (`editorTheme()`) holds the chrome and `HighlightStyle`; `lib/languages.ts` maps extensions to lazily loaded languages through `languageCompartment`.
- File contents come from the Rust command `read_project_file` (review feature `api/files.ts`); binary and over-2 MB files arrive as a notice (`FileContent.kind`), never as text.

## Writing extensions
- Every extension lives in `src/features/editor/lib/extensions/<name>.ts` and is exported as a function that returns an `Extension`.
- For comment markers: data via `StateField` + `StateEffect`, gutter markers via `gutter()`, the inline comment box below a line via `Decoration.widget({ block: true })`.
- Line highlighting with `Decoration.line`; range highlighting with `Decoration.mark`.
- If a widget needs to render React, use `createRoot` and call `root.unmount()` in `WidgetType.destroy()`.

## Diff view
- Use `@codemirror/merge` for agent changes (`MergeView` side by side or `unifiedMergeView` in a single pane).
- Comments can attach to either the old (`old`) or new (`new`) side; always store which side.

## Syntax highlighting
- Languages come from `@codemirror/lang-*` packages and are **lazy-loaded** by file extension (map in `src/features/editor/lib/languages.ts`).
- Unsupported extension → plain text, not an error.
- Highlight colors are defined with `HighlightStyle` using the `--syntax-*` tokens (keyword, string, number, comment, function, type, constant, operator, punctuation, tag, attribute) from `src/app/styles/global.css`, e.g. `color: "var(--syntax-keyword)"`. Editor chrome uses the `--editor-*` tokens (background, gutter, active line, selection, cursor) and diffs use `--diff-*`. Never hard-code colors in an editor theme.

## Performance
- Files with 10k+ lines must open fine. `ViewPlugin`s that scan the document must only work on `view.visibleRanges`.
