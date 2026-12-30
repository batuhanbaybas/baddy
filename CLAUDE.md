# baddy

A desktop code editor for **reviewing AI-agent-written code line by line, leaving feedback and editing it** (code from Claude Code, Cursor, etc.). Target audience: vibe coders — users who did not write the code themselves but want to understand what the agent did, comment on it and send feedback back to the agent.

## Core product loop

1. The user opens a project folder (workspace).
2. The agent's changes (git diff / changed files) are listed.
3. The user reads the diff, leaves **comments on a line or a line range**, and edits the code by hand when needed.
4. Comments are exported in a format the agent can consume (markdown prompt / JSON under `.baddy/`).

Baddy is for a single person, not a team, for now: no built-in merge, pull-request or collaboration features yet (stage, commit and push exist). That is a current focus, not a ban; ask before adding them.

Every feature must serve this loop. A terminal panel exists (the user asked for it; see `features/terminal`). Do not add other general-purpose IDE features (debugger, plugin system) without asking first.

## Stack

- **Shell:** Tauri 2 (Rust, `src-tauri/`)
- **UI:** React 19 + TypeScript (strict) + Vite (`src/`)
- **Routing:** TanStack Router, file-based (`src/app/routes/`, generated `src/app/routeTree.gen.ts`), hash history
- **Rust calls (server state):** TanStack Query v5 — every read from Rust is a query, every action a mutation (`src/lib/tauri/`, rules in `.claude/rules/react-frontend.md` §5)
- **Components & styling:** shadcn/ui with React Aria as the base library + Tailwind CSS v4 (`components.json`, tokens in `src/app/styles/global.css`), icons from `lucide-react`
- **Editor & syntax highlighting:** CodeMirror 6 (`@codemirror/*`, `@codemirror/merge` for diffs, `@codemirror/lang-*` for languages)
- **Agents:** Agent Client Protocol (ACP) over stdio, Rust crate `agent-client-protocol` (`process` feature)
- **Package manager:** `yarn` (never npm/pnpm; `yarn.lock` is the single source of truth)

## Commands

```bash
yarn tauri dev        # run the app in development mode
yarn dev             # Vite dev server only (port 1420), for checking the UI in a browser
yarn build            # production build — release only, not part of routine verification
yarn typecheck        # type checking only
yarn lint             # ESLint (the any ban and layer/import rules are enforced here)
yarn test             # Vitest
cd src-tauri && cargo clippy --all-targets -- -D warnings   # Rust lint
cd src-tauri && cargo test                                  # Rust tests
```

Before calling a change "done": if TS changed, run `yarn typecheck && yarn lint && yarn test`; if Rust changed, run `cargo clippy` + `cargo test`. If the UI changed, check that it runs on the dev server. Do **not** run `yarn build` as a verification step.

Notes:
- React Compiler is enabled (`@rolldown/plugin-babel` + `reactCompilerPreset`). Do not hand-write `useMemo`/`useCallback`.
- `eslint.config.ts` is TypeScript; the `jiti` dev dependency is required to load it.
- shadcn primitives are added with `npx shadcn@latest add <name>` into `src/shared/ui/primitives/` (see the `add-ui-component` skill).
- `tsconfig` is very strict: `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` are on. Do not loosen them; adapt the code instead.
- On this machine, Rust linking needs `SDKROOT` pointing at the MacOSX26.5 SDK (set in `~/.zshrc`). A `tapi error: malformed file ... unknown architecture` linker error means it is missing.

## Architecture (target layout)

The frontend is **feature-based + Atomic Design**. Details and dependency rules: `.claude/rules/react-frontend.md`.

```
src/
  app/                 # shell: router.ts, routes/ (file-based), global styles, shortcuts
  shared/
    ui/                # primitives/ (shadcn) atoms/ molecules/ organisms/ templates/ — domain-agnostic shared UI
    hooks/ lib/ types/ # shared hooks, pure helpers, domain types
  features/
    workspace/         # projects (one codebase) and their workspaces (one task each; Conductor-style), file tree, changed files
    editor/            # CodeMirror setup, extensions, theme, language loading
    review/            # comments, threads, review state
    agent/             # agent input (composer + agent/model pickers); the Agents page (`/agents`, opened from the left menu) signs the user into their own Claude account (commands/claude.rs, claude_account.rs); the agent runs over ACP (acp.rs)
    terminal/          # the terminal panel docked at the bottom of the window: the user's own shell per workspace (xterm.js + a pty in Rust)
    export/            # feedback output for the agent
    rules/             # standing instructions for the agent (all projects or one): the `/rules` page
    preferences/       # user preferences, persisted locally; the Settings page (`/settings`, theme color today)
    # every feature: ui/ model/ api/ lib/ index.ts (public API)
  lib/
    tauri/             # invoke() core and AppError normalization
src-tauri/src/
  commands/            # #[tauri::command] functions, one file per area (fs.rs, git.rs, review.rs)
  error.rs             # single AppError type, serialized to the frontend via serde
  lib.rs               # builder, plugin and handler registration
```

## Non-negotiable rules

- **No `any`.** In no form (explicit, implicit, `as any`, `Record<string, any>`). Use `unknown` + narrowing.
- **No component duplication.** Before writing a new component, search `src/shared/ui/` and `src/features/*/ui/`; reuse it or extend it with a variant.
- **Stay within Atomic Design + feature-based structure**; dependency direction is `app → features → shared`.
- **12-column grid for all layouts** (`Grid`/`GridItem` from `@/shared/ui`), responsive via container queries so it works inside resizable panels. The workbench's resizable panes take their default sizes from grid spans (`spanToPercent`). Details: section 7 of `.claude/rules/react-frontend.md`.
- **No long files.** A Rust file over ~200 lines (tests included) must be split into a directory module with one submodule per responsibility (`mod.rs` re-exports, tests beside their code); see "Module size" in `.claude/rules/tauri-rust.md`. On the frontend a component over ~150 lines is split (`react-frontend.md` §4). Check line counts before calling a change done.
- **English only** for code comments, docs, rules, skills, commit messages, test names and all user-facing UI text.

## Research and staying current

When something needs research (API usage, setup, architectural decisions, debugging):
- **Start with the official, current documentation of the technology in use**: tauri.app (v2), react.dev, codemirror.net, typescriptlang.org, vite.dev, docs.rs, the Zustand docs. Blog posts, Stack Overflow and old-version docs are secondary; when they conflict, the official docs win.
- Check the **installed version** in the project (`package.json`, `Cargo.toml`) and use the docs for that version. Do not apply Tauri 1, pre-React-18 or CodeMirror 5 examples.
- Do not write APIs from memory; verify against the docs when unsure. Do not use deprecated APIs.
- When several approaches exist, pick the **current, recommended** one (e.g. `ref` as a prop in React 19, the Tauri 2 capability system) and briefly state why.
- Before adding a new dependency, check: is it actively maintained, does it ship TS types, does the current stack already cover it? Tell the user.

## Core rules

- File system and git operations happen **on the Rust side**; the frontend only calls typed commands.
- Domain types (Comment, FileChange, Hunk...) must have the same shape on both sides; when you change one, update the other.
- **Never** silently modify or save the user's code; every write happens through an explicit user action.
- Comments are attached to an **anchor**, not a line number (see `.claude/rules/review-domain.md`).
- **Tests cover functions only.** No UI tests (component rendering, snapshots, styles); extract component logic into pure functions and test those (see `.claude/rules/testing.md`).

Detailed per-area rules live in `.claude/rules/`, recurring workflows in `.claude/skills/`.

Release: a `v*` tag runs `.github/workflows/release.yml` (universal macOS `.dmg`, draft release); Homebrew steps are in `packaging/homebrew/README.md` (the cask lives in the separate `homebrew-baddy` tap repository). The app version comes from `package.json`.
