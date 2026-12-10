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
- `lib/extensions/lineActions.ts`: ways to start a comment — a "+" in a margin gutter (`cm-comment-gutter`, shown on the hovered line by `theme.ts`), the line numbers (click one line, or press and drag over several: the range is selected while dragging and requested on release, `lineRangeSelection`), and the comment key (`shortcuts.addComment`, Mod-Enter) for the selected lines (`selectedLines`). `FileEditor` shows a one-line hint under the editor so the feature is discoverable.
- File contents come from the Rust commands `read_project_file` / `write_project_file` (review feature `api/files.ts`); binary and over-2 MB files arrive as a notice (`FileContent.kind`), never as text.

## Writing extensions
- Every extension lives in `src/features/editor/lib/extensions/<name>.ts` and is exported as a function that returns an `Extension`.
- For comment markers: data via `StateField` + `StateEffect`, gutter markers via `gutter()`, the inline comment box below a line via `Decoration.widget({ block: true })`.
- Line highlighting with `Decoration.line`; range highlighting with `Decoration.mark`.
- If a widget needs to render React, render through a portal from the component that owns the view (see `annotations`); use `createRoot` (unmounted in `WidgetType.destroy()`) only for React that needs no app context.

## Diff view
- Use `@codemirror/merge` for agent changes (`MergeView` side by side or `unifiedMergeView` in a single pane).
- Current: `lib/extensions/diffView.ts` puts a `unifiedMergeView` (no accept/reject controls) into the editable document through `diffCompartment`, when `CodeEditor` gets `original` (the last committed text; `null` = no diff). The diff follows edits. It is themed with the `--diff-*` tokens and marks lines with "+" / "−" in the change gutter, so color is not the only signal. `shortcuts.nextChange` / `previousChange` (Alt-F5 / Shift-Alt-F5, as in VS Code; `]` `[` would block typing in an editable file) jump between changes.
- **Split view:** the file header's "Split view" button (shown when there is a base) shows `SplitDiffView` (`MergeView`, read-only, old left / new right, unchanged stretches folded) over the current text including unsaved edits. The normal `CodeEditor` stays mounted but hidden, so edits and comments are never lost; comments are written in the normal view.
- The base comes from `read_base_file` (review `api/files.ts`); `lib/diffBase.ts` (`diffBaseFor`) decides the original text or the notice shown instead (binary, too large, failed). A new file is compared with the empty text, so every line shows as added.
- Comments can attach to either the old (`old`) or new (`new`) side; always store which side. Today comments are only on the new side (deleted lines are read-only blocks).

## Syntax highlighting
- Languages come from `@codemirror/lang-*` packages and are **lazy-loaded** by file extension (map in `src/features/editor/lib/languages.ts`).
- Unsupported extension → plain text, not an error.
- Highlight colors are defined with `HighlightStyle` using the `--syntax-*` tokens (keyword, string, number, comment, function, type, constant, operator, punctuation, tag, attribute) from `src/app/styles/global.css`, e.g. `color: "var(--syntax-keyword)"`. Editor chrome uses the `--editor-*` tokens (background, gutter, active line, selection, cursor) and diffs use `--diff-*`. Never hard-code colors in an editor theme.

## Performance
- Files with 10k+ lines must open fine. `ViewPlugin`s that scan the document must only work on `view.visibleRanges`.

## Language servers (LSP)

- Feature `src/features/lsp/`; Rust side `src-tauri/src/lsp/` + `commands/lsp.rs`. Rust only starts the server process and moves whole JSON messages (`Content-Length` framing); the webview speaks the protocol through `@codemirror/lsp-client`.
- Scope is review only: hover, diagnostics, go to definition (F12, Cmd/Ctrl+click), find references (Shift-F12). No completion, rename, code actions or formatting.
- **Security:** a server command comes only from the built-in presets (`language_servers.json` in the app data folder holds which are allowed). Never run a command read from a project file (including `.baddy/`). Settings has one "Code help" switch (`codeHelpSettings`), off until the user turns it on, which allows all built-in servers; user-defined servers were removed from the UI (Rust still validates a `custom` list, unused); Rust refuses to start one that is off or not installed.
- The server extension is applied through `languageServerCompartment` in `CodeEditor`, never by resetting the state (that would drop unsaved edits). Hover HTML goes through DOMPurify (`lib/sanitize.ts`).
- Known limit: files the agent changes on disk are not announced to the server (no file watching yet).
