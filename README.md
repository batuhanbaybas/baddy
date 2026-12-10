# baddy

**A desktop code editor for reviewing the code your AI agent wrote, line by line.**

Agents like Claude Code and Cursor write a lot of code quickly. baddy is for the moment after: you open the project,
see exactly what the agent changed, read it, leave feedback on the lines you have doubts about, fix small things by
hand, and send the feedback back to the agent. It is built for people who did not write the code themselves but still
want to understand it and stay in control.

> Status: early development (v0.1). macOS is the primary target; the app is built with Tauri 2, so Windows and Linux
> should work but are less tested.

## The review loop

1. **Open a project** (any folder; git repositories get the full experience). Make a **workspace** for each task.
2. **See what changed.** The right pane lists the files the agent added, edited, renamed or deleted, with
   `+added / −removed` counts.
3. **Read the diff** inside the editor: added lines are highlighted, removed lines appear above where they were.
   Switch to a side-by-side **Split view** when that reads better.
4. **Comment on a line or a range.** Click a line number (or drag over several), or select lines and press
   `⌘/Ctrl + Enter`. The comment box opens inline, no dialog.
5. **Edit by hand** when it is faster than asking. Nothing is ever written until you press Save.
6. **Send feedback to the agent.** Your open comments become one markdown prompt (file, lines, the code, your
   comment) that you copy or add straight to the agent's message box.
7. **Mark files reviewed**, stage, commit and push when you are happy.

## Features

### Reviewing
- **Changed files** list with status icons and line counts; open any file as a tab.
- **Review tab** with a "reviewed" switch per file, progress ("3 of 8 files reviewed"), and a *Changed again*
  marker when the agent touches a file you already approved. Marks are remembered per workspace.
- **Inline diff** and **Split view** (old left, new right, unchanged stretches folded); jump between changes with
  `Alt+F5` / `Shift+Alt+F5`.
- **Comments anchored to code, not line numbers.** An anchor stores the lines' text and surrounding context, so a
  comment follows its code when the file changes. If the code is gone, the comment is shown as *outdated* and never
  deleted behind your back.
- **Feedback export** to a markdown prompt, kept readable for both people and agents. Review data is also saved as
  JSON under `.baddy/reviews/` inside the project.

### Editing
- CodeMirror 6 editor with lazy-loaded syntax highlighting, line wrapping, a minimap, undo history and a
  light/dark theme with a selectable accent color.
- Explicit saves with a conflict check: if the agent changed the file on disk while you were editing, baddy tells
  you instead of overwriting it.
- File tree with create, rename, move (drag and drop) and delete (to the Trash, never permanent).
- **Revert** a file to the last commit; a copy of what was discarded is kept in `.baddy/reverted/`.

### Understanding code (language servers)
Optional, per language, and **off until you turn it on** in Settings → Language servers:
- hover to see what a name is, go to definition (`F12` or `⌘/Ctrl`-click), find references (`Shift+F12`) and
  error/warning underlines.
- Presets for TypeScript/JavaScript, Rust, Python and Go (shown as *Found* or *Not found* with an install hint),
  plus **your own server**: any program that speaks the Language Server Protocol over standard input/output.
- Security: a server command only ever comes from the built-in presets or from your own Settings. baddy never runs
  a command read from a project file.
- Not included on purpose: completion, rename, code actions, formatting. baddy is for reading, not writing.

### Talking to the agent
- A message box with model and mode pickers; the agent's conversation streams in, with tool calls and plans.
- Permissions are always yours: when the agent asks to do something, you answer with the agent's own options.
- Connects to your own Claude Code login (baddy never sees a password or token). The Agents page is built for more
  providers (Codex, Gemini CLI, Copilot, Cursor and OpenCode are listed as coming soon). Agents run over the
  [Agent Client Protocol](https://agentclientprotocol.com).
- **Write with agent** drafts a commit message from your staged changes; you read and edit it before committing.

### Git, minimal on purpose
Stage and unstage, commit, push (never forced). No branch switching, merging or history browsing: those are not part
of the review loop.

## Keyboard shortcuts

`Mod` is `⌘` on macOS and `Ctrl` elsewhere. The full list is in the app (left menu → Keyboard shortcuts).

| Shortcut | Action |
| --- | --- |
| `Mod+S` | Save the open file |
| `Mod+Enter` | Comment on the selected lines |
| `Mod+Shift+E` | Add review comments to the agent message |
| `Alt+F5` / `Shift+Alt+F5` | Next / previous change |
| `F12` / `Shift+F12` | Go to definition / find references (language server on) |
| `Mod+J` | Show or hide the conversation with the agent |
| `Mod+B` / `Mod+Shift+B` | Show or hide the workspaces / changed files pane |
| `Mod+Shift+N` | New workspace |

## Getting started

### Requirements
- [Node.js](https://nodejs.org) and [Yarn](https://yarnpkg.com) (classic, v1): the project uses `yarn.lock`, so
  please do not use npm or pnpm
- [Rust](https://rustup.rs) and the [Tauri 2 prerequisites](https://tauri.app/start/prerequisites/) for your OS
- `git` on your PATH
- Optional: [Claude Code](https://claude.com/claude-code) signed in, to chat with the agent; any language servers you
  want to use

### Run

```bash
yarn install
yarn tauri dev
```

`yarn dev` starts only the Vite dev server (port 1420) for working on the UI in a browser; Rust-backed features
need `yarn tauri dev`.

On macOS, if linking fails with `tapi error: malformed file ... unknown architecture`, point `SDKROOT` at your
MacOSX SDK (for example in `~/.zshrc`).

### Checks

```bash
yarn typecheck && yarn lint && yarn test
cd src-tauri && cargo clippy --all-targets -- -D warnings && cargo test
```

## How it is built

| Layer | Technology |
| --- | --- |
| Shell | Tauri 2 (Rust) |
| UI | React 19, TypeScript (strict), Vite, React Compiler |
| Routing | TanStack Router (file-based, hash history) |
| Data from Rust | TanStack Query: every read is a query, every action a mutation |
| Components | shadcn/ui on React Aria, Tailwind CSS v4, lucide icons |
| Editor | CodeMirror 6 (`@codemirror/merge` for diffs, `@codemirror/lsp-client` for language servers) |
| Agents | Agent Client Protocol over stdio |

```
src/
  app/                 shell: router, routes, global styles, shortcuts
  shared/              domain-agnostic UI (atoms → templates), hooks, types
  features/
    workspace/         projects, workspaces, file tree, changed files, git actions
    editor/            CodeMirror setup, diff and split views, extensions
    review/            comments, anchors, file review panel
    agent/             composer, conversation, Agents page
    export/            feedback prompt for the agent
    lsp/               language servers
    preferences/       settings
  lib/tauri/           typed invoke() core and error handling
src-tauri/src/         Rust: files, git (staging), worktrees, ACP agents, LSP, persistence
```

Principles worth knowing:
- File system and git work happens **in Rust**; the frontend only calls typed commands.
- baddy **never silently modifies your code**. Every write is an explicit action.
- Dependencies point one way: `app → features → shared`, enforced by ESLint.
- Only functions are tested (anchor matching, diff parsing, export format, path safety…), not rendered UI.

More detail lives in [CLAUDE.md](CLAUDE.md) and `.claude/rules/`.

## Contributing

Issues and ideas are welcome. Keep changes aligned with the review loop above; general-purpose IDE features
(terminal, debugger, plugins) are out of scope. Code, comments, docs and UI text are in English.
