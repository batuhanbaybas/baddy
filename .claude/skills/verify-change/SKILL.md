---
name: verify-change
description: Before calling a change done, runs type checking, Rust build/lint, tests and, when needed, opens the app for a visual check. Use when a feature or fix is complete, before suggesting a commit.
---

# Verifying a change

Run the checks for whichever side was touched; tell the user about any step you skipped.

## Frontend (if `src/` changed)
```bash
yarn typecheck
yarn lint
yarn test
```

## Rust (if `src-tauri/` changed)
```bash
cd src-tauri && cargo clippy --all-targets -- -D warnings
cd src-tauri && cargo test
```
A linker error like `tapi error: malformed file ... unknown architecture` means `SDKROOT` is not set (see CLAUDE.md), not a code bug.

## If a command signature changed
Check that the Rust struct and the TS type under `src/shared/types/` match field by field (camelCase).

## If the UI changed
Open the app with `yarn tauri dev` (slow; run it in the background) and exercise the changed flow. Check that the core review loop still works:
1. Open a workspace → changed files are listed.
2. A file's diff opens with syntax highlighting.
3. A comment can be added to a line, and it is still in place after closing and reopening the file.
4. The exported markdown contains the correct file/line information.

## Report
Briefly state what you ran and the result; if something failed, show its output — never say "passed".
