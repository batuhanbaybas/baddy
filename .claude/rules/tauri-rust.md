---
paths:
  - "src-tauri/**"
---

# Tauri / Rust rules

## Commands
- Commands live in `src-tauri/src/commands/<area>.rs` (fs.rs, git.rs, review.rs). `lib.rs` only registers them.
- Every command returns `AppResult<T>` (`Result<T, AppError>`). `unwrap()` / `expect()` are forbidden on command paths (only acceptable in the builder inside `run()`).
- Long-running work (large diffs, file scans) must be an `async` command; never block the UI thread.
- Parameter and return types use `#[derive(Serialize, Deserialize)]` + `#[serde(rename_all = "camelCase")]` — the TS side expects camelCase.

## Error type
- A single `AppError` enum (`src-tauri/src/error.rs`) built with `thiserror`. Its `Serialize` impl produces `{ kind, message }`, matching `src/shared/types/error.ts`.
- When adding a variant, add its `kind` string to both `AppError::kind()` and the TS `AppErrorKind` union.
- Add `From` impls for `io::Error`, `git2::Error`, etc.; propagate with `?`.

## Security and the file system
- Every file path must be **inside the open workspace root**. Canonicalize the path in commands and verify it sits under the root (path traversal protection).
- Writing to user files only happens through an explicit "save" action. Before writing, check whether the on-disk content changed (mtime/hash) — the agent may have modified the file in the background.
- When adding a new plugin or permission, update `src-tauri/capabilities/default.json` with the narrowest permission possible. Prefer your own commands over broad permissions like `fs:default`.
- `csp: null` in `tauri.conf.json` is for development; a real CSP must be defined before release.

## Git
- Reading uses the `git2` crate (status, diff, reading blobs). Writing runs the user's own `git` through `worktrees::run_git` (hooks, LFS and config apply as in a terminal). The writes that exist are the workspace worktrees and, in `staging/`, stage / unstage / commit (`stage_files_of_project`, `unstage_files_of_project`, `commit_staged_of_project`, and `push_project` in `staging/sync.rs`: the current branch to its upstream, or to `origin` (or the only remote) with `--set-upstream` the first time; never forced, no tags; `GitStatus.sync` carries `hasRemote` / `hasUpstream` / `ahead`. Paths checked with `ensure_plain_relative` and passed with `--literal-pathspecs`; a commit needs a non-empty message and something staged). `suggest_commit_message` runs the agent in a throwaway session (`<workspaceId>:commit-message`, plan mode) on the staged diff and refuses its tool requests; it never commits. Local branches can be listed, created, switched and deleted (`staging/branches.rs`, commands in `commands/branches.rs`): names are checked with `git check-ref-format`, a switch never forces (git refuses when uncommitted changes would be overwritten, and a branch checked out in another worktree), a delete uses `-d` (never `-D`) and refuses the checked-out branch. Do not add other writing operations (force push, reset, deleting remote branches) without asking first.

## Quality
- After a change: `cargo clippy --all-targets -- -D warnings` and `cargo test`.
- Keep pure logic (diff parsing, anchor matching) in modules separate from commands and test it with `#[cfg(test)]`.
- All comments and doc comments are in English.

## Agents
- **One provider for now: Claude Code, with the user's own account.** baddy provides no account and never sees a password or token: `claude_account/` runs the user's installed `claude` CLI: `claude auth status --json` (state, email, plan; the exit code is ignored, signed out exits 1 but still prints JSON), `claude auth login --claudeai|--console` (the CLI opens the browser and stores the login itself; 5 minute limit, cancellable, `kill_on_drop`), `claude auth logout`. The Claude ACP adapter only offers terminal-type auth methods (`authenticate` does not apply), so sign-in must go through the CLI, not through ACP.
- `executables.rs` finds programs (PATH plus the usual install folders, since a Dock-started app has a short PATH). The agent code is split by responsibility: `agents/` (pure: `Agent` / `AgentModel` / `AgentMode` / `AgentMessage`, the built-in catalog, `validate_message`), `claude_agent.rs` (`claude_launch`, how the adapter is started), and one commands file per area: `commands/agent.rs` (`list_agents`, `list_agent_models`), `commands/claude.rs` (`claude_account`, `claude_sign_in`, `cancel_claude_sign_in` with one sign-in at a time through `SignInControl`, `claude_sign_out`) and `commands/conversation.rs` (`send_agent_message`, `answer_agent_permission`, `cancel_agent_turn`, `reset_agent_conversation`). A command file only validates, calls these modules and returns; keep logic in the pure modules.
- **Protocol for running the agent: ACP (Agent Client Protocol, <https://agentclientprotocol.com>)**, JSON-RPC 2.0 over stdin/stdout, via the `agent-client-protocol` crate (`process` feature; stable v1 API only, no `unstable_*`). baddy is the ACP *client* and spawns the agent (Claude's adapter `@agentclientprotocol/claude-agent-acp`, Node >= 22) as a subprocess. MCP is a different layer (the agent's tools and data); it goes to agents in `session/new` `mcpServers` later. `acp/` (launch, probe, models) has the launch spec and the handshake (`probe`, not used by a command yet; `probe_models` / `model_options` read the agent's own `model` config option); `agent_session/` runs conversations. The session key is a **chat id** (`AgentMessage.chatId`; a workspace can have several chats), and a chat's history is saved in `persistence/chats.rs` (`.baddy/chats/<workspaceId>.json`, opaque chats, same atomic write and `.baddy/.gitignore` as reviews; `load_chats` / `save_chats`).
- **Model list:** `list_agent_models(agentId)` starts the agent in an empty folder of baddy's own (`<temp>/baddy-model-list`; no project is read, nothing goes to the model), reads the `model` option from `session/new` and stops it, within `MODEL_LIST_LIMIT` (90 s: the first run downloads the adapter). Names carry versions ("Opus 5.5"); the frontend decides which ones the message box shows.
- **Conversations (`agent_session/`):** one long-lived ACP session per chat (`AgentSessions`, keyed by chat id; a task per session owns the agent subprocess and serves turns from an mpsc queue; dropping the handle stops the agent). `send_agent_message(request, onEvent: Channel<AgentEvent>)` requires the project path to be a registered root and the user to be signed in, then runs `initialize`, `session/new` (cwd = project), `session/set_mode` / `session/set_config_option` (model, matched by alias against the agent's own model option; skipped when none matches) and `session/prompt`; it resolves with the stop reason and streams `AgentEvent`s meanwhile (message and thought chunks, tool calls and updates with diffs, plan, permission requests). Later messages reuse the session, so the agent keeps its context; a failed start or a dead agent ends the session and the next message starts a new one. Sessions are in memory only.
- **baddy offers the agent no `fs/*` or terminal capability**: the agent edits files with its own tools. Every permission request is shown to the user and waits for `answer_agent_permission` (an option the agent offered, or refuse); only offered options are accepted, an answer for no running turn is refused, and `cancel_agent_turn` (`session/cancel`) refuses everything pending and lets the agent end the turn as `cancelled`. `reset_agent_conversation` ends the session. The permission callback never blocks the ACP dispatch loop (the wait runs in a spawned task). The agent has its own tools for everything outside the project, so the permission prompt is the user's control; "bypass permissions" is deliberately not offered as a mode.
- Tests run the whole flow against a stand-in ACP agent written in Python (`FAKE_AGENT`); the real adapter (`npx` downloads it on first use) is not exercised by tests.

- Keep `Agent` / `AgentModel` / `AgentMode` / `AgentMessage` / `ClaudeAccount` identical to `src/shared/types/agent.ts`.

## Projects and native dialogs
- Local project folders are picked by the Rust command `pick_project_folder` (`commands/project.rs`) with `tauri-plugin-dialog`'s `blocking_pick_folder()` — inside an `async` command, never on the main thread. The webview gets **no** `dialog:*` permission: plugins used only from Rust need no capability entry.
- `projects::inspect_folder` resolves the pick to the git repository root (`git rev-parse --show-toplevel`) and reads the `origin` remote and current branch through the `git` CLI; a missing git or a non-repo folder yields `isGitRepo: false`, not an error.
- Every picked root is registered in `ProjectRegistry` (managed state). It is the security boundary: any future command that takes a path must canonicalize it and check `registry.contains(path)` first. The registry is in memory; at startup `load_app_state` registers the saved project folders again (see "Persistence").
- Filesystem tests use `tempfile` (dev-dependency) and real `git` where git behavior is under test.
- `forget_project` removes a root from the registry when the user removes the project. `list_project_directory(projectPath, relativeDir)` first requires `projectPath` to be exactly a registered root, then `files::resolve_inside` rejects `..`, absolute paths and symlinks that resolve outside the root (`outsideWorkspace`). Listings use the `ignore` crate so `.gitignore`d entries and `.git` are hidden; symlinks are never followed as folders.
- `read_project_file(projectPath, relativePath)` uses the same root check and `resolve_inside`, never writes, and returns a tagged `FileContent`: `text` (UTF-8, BOM stripped), `binary` (a NUL byte in the first 8000 bytes or not UTF-8; bytes not sent) or `tooLarge` (over `MAX_VIEWABLE_FILE_BYTES`, 2 MB).
- `write_project_file(projectPath, relativePath, text, expectedVersion)` is the only command that writes user files, and only from an explicit save. It overwrites an existing file only (no creating), refuses with `conflict` when the bytes on disk no longer match `expectedVersion` (`content_version`, also returned by `read_project_file`), writes atomically (temp file + rename) and keeps the file's permissions and BOM. `expectedVersion: null` overwrites and is sent only after the user chose "Overwrite".

## Clipboard
- `copy_to_clipboard(text)` (`commands/clipboard.rs`) writes through `tauri-plugin-clipboard-manager` from Rust; like the dialog plugin, the webview gets no `clipboard-manager:*` permission. The webview's own Clipboard API is not used (it is permission-gated and differs between webviews).

## Changes (git diff)
- `changes/` (git2, read-only) compares `HEAD` with the working tree including the index and untracked, non-ignored files (`diff_tree_to_workdir_with_index`, renames detected). `list_project_changes(projectPath)` returns `ProjectChanges { isGitRepo, files: FileChange[] }` with per-file `status` (added / modified / deleted / renamed + `oldPath`) and line counts; a non-repo folder is `isGitRepo: false`, a repo without commits treats every file as added.
- `read_base_file(projectPath, relativePath)` returns the `HEAD` version as `BaseFile` (`none` outside git, `text` — empty when the file is not in `HEAD` —, `binary`, `tooLarge`).
- `resolve_inside` reports a missing file as `notFound`, so the UI can say "This file was deleted".
- The frontend polls `list_project_changes` through a TanStack Query (workspace `api/queries.ts`: `refetchInterval` 4 s while the window is visible, and on focus; saving a file invalidates it); there is no file watcher yet.

## Persistence
- `persistence/` (pure file logic, tested with `tempfile`) + `commands/persistence.rs`. Two versioned (`"version": 1`) JSON files, both written atomically (temp file in the same folder + rename):
  - **App state** — `state.json` in the app data folder (`load_app_state` / `save_app_state`): projects, workspaces, the active workspace, open file tabs and the files marked reviewed (`reviewed`, opaque to Rust, defaults to empty for older files). `load_app_state` registers every saved project folder that still exists in `ProjectRegistry`; a missing folder stays in the list and its files report `notFound`. `save_app_state` only accepts a project folder that is registered or already in the saved file, so the webview cannot grant itself access to a folder by saving it.
  - **Review** — `<project>/.baddy/reviews/<sessionId>.json` (`load_review` / `save_review`, `sessionId` = the workspace id, restricted to letters, digits, `-`, `_` so it cannot leave the folder). The first write also creates `.baddy/.gitignore` containing `*`, so `.baddy/` never shows up in `git status` or the changes list, and the user's own `.gitignore` is untouched. Comments are kept as opaque JSON in Rust; the frontend owns and validates their shape.
- A file that does not parse is renamed to `*.corrupt` (and treated as empty); a file with another `version` is refused with `unsupported` and left alone. When a schema changes, bump `FORMAT_VERSION` and migrate in `read_versioned`.

## Terminal
- `terminal/` + `commands/terminal.rs`: one pseudo-terminal per workspace (`portable-pty`), keyed by the workspace id (letters, digits, `-`, `_` only). `open_terminal` requires the project path to be a registered root, starts the user's `$SHELL` (login shell, `TERM=xterm-256color`) in it and streams `TerminalEvent`s (`output` text, `exited`) over a `Channel`; a reader thread turns bytes into text through `Utf8Chunker` so a character is never cut in half. `write_terminal`, `resize_terminal`, `close_terminal` (kills the shell). Starting a terminal with an id that exists replaces it. Nothing here runs a command by itself: only what the user types reaches the shell.

## Module size
- **Non-negotiable:** no `.rs` file grows past ~200 lines (tests included). When an edit would cross it, split first. Check with `find src-tauri/src -name '*.rs' | xargs wc -l | sort -rn | head`.
- A module over ~200 lines is a directory: `mod.rs` holds the doc comment and `pub use` re-exports (so paths like `crate::files::read_file` stay stable), one submodule per responsibility, tests next to the code they cover, shared test helpers in a `#[cfg(test)] mod test_support`. Use `pub(super)` for items only sibling submodules need.

## Creating and moving files
- `commands/entries.rs`: `create_project_file`, `create_project_folder`, `move_project_entry` (logic in `files/create.rs`, `files/relocate.rs` and `files/remove.rs`). They only run from explicit user actions, never replace anything (`conflict` for a taken name, checked without following symlinks), refuse names with separators or `..`, refuse moving a folder into itself, and move a symlink itself, not its target. `delete_project_entry` (`files/remove.rs`) moves an entry to the system Trash with the `trash` crate (never a permanent delete), only after the UI confirmed it; the root and paths outside the project are refused. Its real-Trash test is `#[ignore]`d: `cargo test trashes_a_file -- --ignored`.
