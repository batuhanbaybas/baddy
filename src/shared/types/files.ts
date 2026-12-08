/** One entry of a project folder listing. Same shape as `DirectoryEntry` in src-tauri/src/files.rs. */
export type DirectoryEntry = {
  name: string;
  /** Path relative to the project root, `/`-separated (e.g. `src/app/main.tsx`). */
  path: string;
  kind: "file" | "directory";
};
