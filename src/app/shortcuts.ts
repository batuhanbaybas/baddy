/**
 * Single source of truth for every keyboard shortcut in the app.
 * CodeMirror keymaps and UI hotkeys (`useHotkey` from @/shared/hooks) both read their definitions from here.
 */
export const shortcuts = {
  newWorkspace: { key: "Mod-Shift-n", description: "New workspace" },
  saveFile: { key: "Mod-s", description: "Save the open file" },
  addComment: { key: "Mod-Enter", description: "Comment on the selected lines" },
  addFeedbackToMessage: { key: "Mod-Shift-e", description: "Add review comments to the agent message" },
  toggleConversation: { key: "Mod-j", description: "Show or hide the conversation with the agent" },
  togglePrimarySidebar: { key: "Mod-b", description: "Show or hide the workspaces pane" },
  toggleSecondarySidebar: { key: "Mod-Shift-b", description: "Show or hide the changed files pane" },
  nextChange: { key: "Alt-F5", description: "Go to the next change" },
  previousChange: { key: "Shift-Alt-F5", description: "Go to the previous change" },
} as const satisfies Record<string, Shortcut>;

export type Shortcut = {
  /** CodeMirror key notation, e.g. "Mod-Enter" (Mod = ⌘ on macOS, Ctrl elsewhere) */
  key: string;
  /** Description shown in the UI */
  description: string;
};

export type ShortcutId = keyof typeof shortcuts;
