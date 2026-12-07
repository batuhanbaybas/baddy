/**
 * Uygulamadaki tüm klavye kısayollarının tek kaynağı.
 * CodeMirror keymap'leri ve UI hotkey'leri buradaki tanımları kullanır.
 */
export const shortcuts = {} as const satisfies Record<string, Shortcut>;

export type Shortcut = {
  /** CodeMirror key notation, örn. "Mod-Enter" */
  key: string;
  /** UI'da gösterilecek açıklama */
  description: string;
};

export type ShortcutId = keyof typeof shortcuts;
