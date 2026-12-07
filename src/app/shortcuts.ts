/**
 * Single source of truth for every keyboard shortcut in the app.
 * CodeMirror keymaps and UI hotkeys both read their definitions from here.
 */
export const shortcuts = {} as const satisfies Record<string, Shortcut>;

export type Shortcut = {
  /** CodeMirror key notation, e.g. "Mod-Enter" */
  key: string;
  /** Description shown in the UI */
  description: string;
};

export type ShortcutId = keyof typeof shortcuts;
