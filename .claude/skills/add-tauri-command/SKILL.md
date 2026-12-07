---
name: add-tauri-command
description: Adds a new Tauri command end to end — Rust function, error handling, handler registration, capability, TS type and typed invoke wrapper. Use whenever the frontend needs data from Rust or access to the disk/git.
---

# Adding a Tauri command

Never leave a command half-done: all of the steps below land in a single change.

## 1. Rust function
In `src-tauri/src/commands/<area>.rs` (create it if missing and add `pub mod <area>;` to `commands/mod.rs`):

```rust
use crate::error::AppResult;
use serde::Serialize;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileContent {
    pub path: String,
    pub text: String,
    pub hash: String,
}

#[tauri::command]
pub async fn read_file(state: tauri::State<'_, crate::AppState>, path: String) -> AppResult<FileContent> {
    let abs = crate::workspace::resolve_in_workspace(&state, &path)?; // path traversal check
    // ...
}
```

Checklist:
- Returns `AppResult<T>`, no `unwrap`.
- If it takes a file path, the path is verified to be inside the workspace root.
- `async` if the work is long-running.
- Structs use `#[serde(rename_all = "camelCase")]`.
- A new error case → new `AppError` variant + its `kind` string in `AppError::kind()` and in the TS `AppErrorKind` union.

## 2. Registration
`src-tauri/src/lib.rs` → `tauri::generate_handler![..., commands::<area>::read_file]`.

If a new plugin is used, add the narrowest permission to `src-tauri/capabilities/default.json`.

## 3. TS type
Add the return/parameter types under `src/shared/types/`, with exactly the same fields as the Rust struct (camelCase), and export them from `src/shared/types/index.ts`.

## 4. Typed wrapper
Put it in the `api/` folder of the feature that uses the command: `src/features/<feature>/api/<name>.ts`. Always go through `call<T>()` from `@/lib/tauri` (`src/lib/tauri/invoke.ts`) — it already normalizes errors to `AppError`; never re-implement that.

```ts
// src/features/workspace/api/readFile.ts
import { call } from "@/lib/tauri";
import type { FileContent } from "@/shared/types";

export function readFile(path: string): Promise<FileContent> {
  return call<FileContent>("read_file", { path });
}
```

Export it from the feature's `index.ts` if it is needed outside the feature.

Note: invoke argument keys are camelCase (Tauri converts them to the snake_case Rust parameters automatically).

## 5. Verify
```bash
cd src-tauri && cargo clippy --all-targets -- -D warnings
yarn typecheck
yarn lint
```
If pure logic was added, write a Rust test (`cargo test`).
