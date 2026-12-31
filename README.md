<div align="center">

<img src="src-tauri/icons/128x128@2x.png" alt="baddy logo" width="128" height="128">

# baddy

**Review the code your AI agent wrote, line by line.**

A desktop code editor for reading what the agent changed, commenting on the exact lines,<br>
fixing small things by hand and sending your feedback straight back.

[![Latest release](https://img.shields.io/github/v/release/batuhanbaybas/baddy?label=release)](https://github.com/batuhanbaybas/baddy/releases/latest)
[![Platforms](https://img.shields.io/badge/platform-macOS%20%7C%20Linux%20%7C%20Windows-lightgrey)](#installation)
[![Built with Tauri 2](https://img.shields.io/badge/built%20with-Tauri%202-24C8DB)](https://tauri.app)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[**Download**](https://github.com/batuhanbaybas/baddy/releases/latest) ·
[Features](#features) ·
[Installation](#installation) ·
[Development](#development)

<br>

<img src="docs/screenshot.jpg" alt="Reviewing a diff in baddy, with a comment for the agent below the changed line" width="900">

</div>

---

## Why baddy

Agents such as Claude Code and Cursor produce a lot of code very quickly. The hard part comes afterwards:
understanding what changed, deciding whether it is right, and telling the agent precisely what to fix.

baddy is built for that moment, and for people who did not write the code themselves but want to understand it and
stay in control of it.

- **See every change.** Added, edited, renamed and deleted files, with line counts and inline or side-by-side diffs.
- **Point at the problem.** Comment on a line or a range instead of describing it in a chat box.
- **Close the loop.** Your comments become one structured prompt that goes back to the agent.
- **Nothing happens behind your back.** Your code is only written when you take an explicit action.

> [!NOTE]
> baddy is in early development. macOS is the primary target; Linux and Windows builds are provided but less tested.

## How it works

| Step | What you do |
| :---: | --- |
| **1. Open** | Open a local folder or clone a git repository, then create a workspace for your task. |
| **2. Read** | Walk through the changed files and their diffs. |
| **3. Comment** | Click a line number, drag over several, or select code and press `⌘/Ctrl + Enter`. |
| **4. Send** | Add your open comments to the agent's message, or copy them as markdown. |
| **5. Ship** | Mark files as reviewed, then stage, commit and push. |

## Features

### Code review

- **Inline and split diffs**, with keyboard navigation between changes.
- **Comments anchored to code, not line numbers.** A comment follows its lines when the file changes. If the code
  disappears, the comment is marked *outdated*, never silently deleted.
- **Review progress** per file, with a *Changed again* marker when the agent touches a file you already approved.
- **Agent-ready feedback:** file, lines, code and your comment in a single markdown prompt.

### Editor

- CodeMirror 6 with syntax highlighting, minimap, line wrapping and undo history.
- Light and dark themes with a selectable accent color.
- **Conflict-safe saving:** if the file changed on disk while you were editing, baddy tells you instead of
  overwriting it.
- File tree with create, rename, duplicate, drag-and-drop move and delete to the Trash.
- **Revert** a file to the last commit, with a copy of the discarded content kept.

### Agent workflow

- **Parallel workspaces.** Each one has its own git worktree, branch and chats, so several agents can work on
  different tasks at once. You can see at a glance which one is working or waiting for you.
- **Built-in conversation** with model and mode pickers, streamed tool calls and plans, and saved chat history.
- **Rules:** standing instructions for the agent, for all projects or just one.
- **You stay in charge of permissions.** When the agent asks to do something, you decide.
- **Your own Claude account.** baddy connects through your Claude Code login and never sees your password or token.
  Communication uses the open [Agent Client Protocol](https://agentclientprotocol.com).

### Git and terminal

- Stage, unstage, commit and push (never forced).
- Create, switch and delete local branches; anything that would lose work is refused.
- Draft a commit message with the agent, then edit it before committing.
- A terminal panel with your own shell in each workspace.
- One window per project.

## Installation

Get the installer from the [**latest release**](https://github.com/batuhanbaybas/baddy/releases/latest).

| Platform | Package |
| --- | --- |
| macOS (Apple Silicon and Intel) | `.dmg` |
| Linux | `.deb`, `.rpm`, `.AppImage` |
| Windows | `.msi`, `-setup.exe` |

**Requirements:** `git`. To chat with the agent you also need [Node.js](https://nodejs.org) 22 or newer and
[Claude Code](https://claude.com/claude-code) signed in to your account.

### Homebrew (macOS)

```bash
brew tap batuhanbaybas/baddy
```

```bash
brew install baddy
```

If Homebrew asks you to trust the third-party tap, run `brew trust batuhanbaybas/baddy` and install again.
Update with `brew upgrade --cask baddy`.

### First launch

The builds are not code-signed or notarized yet, so your operating system may warn you the first time.

<details>
<summary><b>macOS</b></summary>

<br>

1. Open the `.dmg` and drag **baddy** into **Applications**.
2. Open baddy. If macOS says it cannot be opened or is damaged, either:
   - go to **System Settings → Privacy & Security** and click **Open Anyway** (on versions before macOS 15 you can
     also right-click the app and choose **Open**), or
   - run this once in Terminal:

     ```bash
     xattr -dr com.apple.quarantine /Applications/baddy.app
     ```

Installing with Homebrew handles this for you.

</details>

<details>
<summary><b>Windows</b></summary>

<br>

If Microsoft Defender SmartScreen shows "Windows protected your PC", click **More info**, then **Run anyway**.

</details>

<details>
<summary><b>Linux</b></summary>

<br>

- Debian / Ubuntu: `sudo apt install ./baddy_*_amd64.deb`
- Fedora / openSUSE: `sudo dnf install ./baddy-*.rpm`
- AppImage: `chmod +x baddy_*.AppImage`, then run it.

</details>

## Keyboard shortcuts

`Mod` is `⌘` on macOS and `Ctrl` elsewhere.

| Shortcut | Action |
| --- | --- |
| `Mod+Enter` | Comment on the selected lines |
| `Mod+Shift+E` | Add review comments to the agent message |
| `Alt+F5` / `Shift+Alt+F5` | Next / previous change |
| `Mod+S` | Save the open file |
| `Mod+T` | New chat with the agent |
| `Mod+Shift+N` | New workspace |
| `Mod+J` | Toggle the agent conversation |
| ``Ctrl+` `` | Toggle the terminal |
| `Mod+B` / `Mod+Shift+B` | Toggle the workspaces / changed files pane |

## Your data

Review comments and chat history are stored as plain JSON in a `.baddy/` folder inside your project. The folder
ignores itself, so it never shows up in git. Rules are kept outside your projects.

## Development

### Prerequisites

- [Node.js](https://nodejs.org) 22+ and [Yarn](https://yarnpkg.com) classic (v1). Please do not use npm or pnpm.
- [Rust](https://rustup.rs) and the [Tauri 2 prerequisites](https://tauri.app/start/prerequisites/) for your OS.
- `git` on your `PATH`.

### Run from source

```bash
git clone https://github.com/batuhanbaybas/baddy.git
```

```bash
cd baddy && yarn install
```

```bash
yarn tauri dev
```

`yarn dev` starts only the Vite server (port 1420) for UI work in a browser; features backed by Rust need
`yarn tauri dev`.

On macOS, if linking fails with `tapi error: malformed file ... unknown architecture`, point `SDKROOT` at your
MacOSX SDK.

### Checks

```bash
yarn typecheck && yarn lint && yarn test
```

```bash
cd src-tauri && cargo clippy --all-targets -- -D warnings && cargo test
```

### Architecture

| Layer | Technology |
| --- | --- |
| Shell | Tauri 2 (Rust) |
| UI | React 19, TypeScript (strict), Vite, React Compiler |
| Routing and data | TanStack Router, TanStack Query |
| Components | shadcn/ui on React Aria, Tailwind CSS v4 |
| Editor | CodeMirror 6 |
| Agents | Agent Client Protocol over stdio |

```
src/
  app/         shell: router, routes, global styles, shortcuts
  shared/      domain-agnostic UI, hooks, types
  features/    workspace, editor, review, agent, terminal, export, rules, preferences
  lib/tauri/   typed invoke() core and error handling
src-tauri/     Rust: files, git, worktrees, terminal, agents, persistence
```

File system and git work happens in Rust, the frontend calls only typed commands, and dependencies point one way
(`app → features → shared`). Details are in [CLAUDE.md](CLAUDE.md) and `.claude/rules/`.

## Contributing

Issues and ideas are welcome. baddy is focused on the review loop: general-purpose IDE features such as a debugger
or a plugin system are out of scope, so please open an issue before building one. Code, comments, documentation and
UI text are written in English.

## License

Released under the [MIT License](LICENSE).
