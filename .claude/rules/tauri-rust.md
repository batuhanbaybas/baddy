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
- Use the `git2` crate for git operations (never shell out to `git`). Read-only: status, diff, reading blobs. Do not add writing operations such as commit/push/reset without asking first.

## Quality
- After a change: `cargo clippy --all-targets -- -D warnings` and `cargo test`.
- Keep pure logic (diff parsing, anchor matching) in modules separate from commands and test it with `#[cfg(test)]`.
- All comments and doc comments are in English.
