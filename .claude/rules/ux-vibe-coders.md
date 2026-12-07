---
paths:
  - "src/**/*.{tsx,css}"
---

# UX rules (audience: vibe coders)

The user did not write the code and may not know every line of it. The UI must assume this.

- **Review first:** the opening screen answers "what did it change?": changed files, added/removed line counts. Never open to an empty editor.
- **Leaving a comment must take one action:** click a line number, or select and press `Cmd/Ctrl+Enter` → the comment box opens inline. No modals.
- **Keyboard first:** every frequent action has a shortcut (next/previous change `]` `[`, next file, add comment, export). Shortcuts are defined in one place (`src/app/shortcuts.ts`).
- **Reduce jargon:** do not show terms like "hunk" or "HEAD~1" in the UI; use plain labels such as "change block" or "agent's last round".
- **Prevent loss:** unsaved edits and unexported comments are visibly marked; the user is warned when closing the window.
- **State is always visible:** if a file changed on disk externally (the agent may still be running), show a banner; never overwrite silently.
- Empty states (no workspace, no changes, no comments) include a short text saying what to do next.
- All UI text is in English: short, plain and action-oriented ("Open folder", not "Initialize workspace").
- Accessibility: `aria-label` on all icon-only buttons, a visible focus ring, and color is never the only signal (added/removed lines also get an icon/marker).
