/**
 * Single source of truth for every keyboard shortcut in the app.
 * CodeMirror keymaps and UI hotkeys (`useHotkey` from @/shared/hooks) both read their definitions from here.
 */
export const shortcuts = {
  newWorkspace: { key: "Mod-Shift-n", group: "Workspace", description: "New workspace" },
  saveFile: { key: "Mod-s", group: "Files", description: "Save the open file" },
  addComment: { key: "Mod-Enter", group: "Review", description: "Comment on the selected lines" },
  addFeedbackToMessage: {
    key: "Mod-Shift-e",
    group: "Review",
    description: "Add review comments to the agent message",
  },
  toggleConversation: { key: "Mod-j", group: "Workspace", description: "Show or hide the conversation with the agent" },
  togglePrimarySidebar: { key: "Mod-b", group: "Workspace", description: "Show or hide the workspaces pane" },
  toggleSecondarySidebar: {
    key: "Mod-Shift-b",
    group: "Workspace",
    description: "Show or hide the changed files pane",
  },
  goToDefinition: { key: "F12", group: "Review", description: "Go to the definition of the symbol" },
  findReferences: { key: "Shift-F12", group: "Review", description: "Find where the symbol is used" },
  nextChange: { key: "Alt-F5", group: "Review", description: "Go to the next change" },
  previousChange: { key: "Shift-Alt-F5", group: "Review", description: "Go to the previous change" },
} as const satisfies Record<string, Shortcut>;

export const SHORTCUT_GROUPS = ["Workspace", "Review", "Files"] as const;
export type ShortcutGroup = (typeof SHORTCUT_GROUPS)[number];

export type Shortcut = {
  /** CodeMirror key notation, e.g. "Mod-Enter" (Mod = ⌘ on macOS, Ctrl elsewhere) */
  key: string;
  /** Where it is listed on the Keyboard shortcuts page. */
  group: ShortcutGroup;
  /** Description shown in the UI */
  description: string;
};

export type ShortcutId = keyof typeof shortcuts;

/** The shortcuts for the Keyboard shortcuts page: one entry per group (in `SHORTCUT_GROUPS` order), empty groups left out. */
export function groupedShortcuts(
  all: readonly Shortcut[] = Object.values(shortcuts),
): { title: ShortcutGroup; items: Shortcut[] }[] {
  return SHORTCUT_GROUPS.map((title) => ({ title, items: all.filter((shortcut) => shortcut.group === title) })).filter(
    (group) => group.items.length > 0,
  );
}
