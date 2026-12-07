---
paths:
  - "src/**/*.test.{ts,tsx}"
  - "src/lib/**"
  - "src/features/review/**"
  - "src-tauri/src/**"
---

# Testing rules

- Frontend: Vitest. The test file sits next to the file under test: `anchor.ts` → `anchor.test.ts`.
- Rust: `#[cfg(test)] mod tests` in the same file. Tests that need the file system use a temporary directory via `tempfile`.
- **Mandatory test coverage:** anchor re-matching, diff/hunk parsing, export format, review file read/write and migrations, path traversal checks.
- **Only functions are tested.** No UI tests: no component rendering, snapshot, style/CSS or visual tests. When a component contains logic worth testing, extract it into a pure function next to it (e.g. `gridClasses.ts`) and test that function.
- Test names and descriptions are in English.
- Tests never write to real user files or to the repository's own `.baddy/` folder.
