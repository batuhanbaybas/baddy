---
name: add-language-support
description: Adds syntax highlighting support for a new programming language to the editor (CodeMirror lang package or legacy mode). Use when a file type shows up as plain text or the user asks for a new language.
---

# Adding language support

## 1. Find the package
Order of preference:
1. Official package: `@codemirror/lang-<language>` (javascript, python, rust, html, css, json, markdown, sql, java, cpp, php, go, xml, yaml...).
2. Otherwise a StreamLanguage mode from `@codemirror/legacy-modes` (e.g. shell, toml, ruby, swift).
3. If neither exists, ask the user; do not write your own Lezer grammar.

```bash
yarn add @codemirror/lang-<language>
```

## 2. Add it to the map
Add it as a **lazy** loader to the map in `src/features/editor/lib/languages.ts`:

```ts
const loaders: Record<string, () => Promise<LanguageSupport | StreamLanguage<unknown>>> = {
  py: () => import("@codemirror/lang-python").then((m) => m.python()),
  sh: () =>
    import("@codemirror/legacy-modes/mode/shell").then((m) => StreamLanguage.define(m.shell)),
  // ...
};
```

- Register every extension of the language (e.g. `ts`, `tsx`, `mts`, `cts`).
- Map special extensionless files (`Dockerfile`, `Makefile`) by file name.
- No static imports; they bloat the bundle.

## 3. Check the highlight style
Make sure the new language's tokens (`tags.*`) are colored by the existing `HighlightStyle`; add missing colors for both the light and dark themes.

## 4. Verify
- `yarn typecheck` and `yarn lint`
- Open a sample file in that language with `yarn tauri dev`; check that highlighting also works in the diff view.
