---
name: add-editor-extension
description: Adds a new extension to the CodeMirror 6 editor — gutter marker, line highlight, block widget below a line (such as a comment box), keyboard shortcut or state field. Use for any work that changes how the editor looks or behaves.
---

# Adding a CodeMirror extension

Before writing, check the installed `@codemirror/*` versions in `package.json` and confirm APIs against the reference at codemirror.net/docs/ref.

## 1. Which building block?
| Need | Use |
|---|---|
| Data owned by the extension (e.g. comment list) | `StateField` + `StateEffect` |
| Marker next to the line number | `gutter({ markers })` + `GutterMarker` |
| Color a whole line | `Decoration.line({ class })` |
| Highlight a text range | `Decoration.mark({ class })` |
| Block below a line (comment box) | `Decoration.widget({ block: true, side: 1, widget })` |
| Viewport-dependent computation | `ViewPlugin` (only over `view.visibleRanges`) |
| Shortcut | `keymap.of([...])` — also register the key in `src/app/shortcuts.ts` |

Block decorations cannot be provided from a `ViewPlugin`; they must come from a `StateField` via `EditorView.decorations.from(field)`.

## 2. File skeleton
`src/features/editor/lib/extensions/<name>.ts`:

```ts
import { StateField, StateEffect, type Extension } from "@codemirror/state";
import { EditorView, Decoration, type DecorationSet } from "@codemirror/view";

export const setItems = StateEffect.define<Item[]>();

const itemsField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes); // shift positions through edits
    for (const e of tr.effects) if (e.is(setItems)) deco = build(tr.state, e.value);
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

export function itemsExtension(): Extension {
  return [itemsField, baseTheme];
}
```

## 3. Sending data from React
Send extension data from React with `view.dispatch({ effects: setItems.of(items) })`; never recreate the extension.

## 4. React inside a widget
In a `WidgetType` subclass, call `createRoot(el).render(...)` in `toDOM()` and `root.unmount()` in `destroy()`. Implement the widget's `eq()` so it is not redrawn unnecessarily.

## 5. Styling
`EditorView.baseTheme({ ".cm-baddy-comment": { ... } })` with CSS variables (tokens) for colors. Prefix class names with `cm-baddy-`.

## 6. Verify
`yarn typecheck` and `yarn lint`, then use `yarn tauri dev` to check that scrolling and editing stay smooth in a large file (5k+ lines).
