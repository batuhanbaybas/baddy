/** One entry of a project folder listing. Same shape as `DirectoryEntry` in src-tauri/src/files.rs. */
export type DirectoryEntry = {
  name: string;
  /** Path relative to the project root, `/`-separated (e.g. `src/app/main.tsx`). */
  path: string;
  kind: "file" | "directory";
  /** Git leaves this entry out (ignored, or `.git` itself). */
  ignored: boolean;
};

/** A file's contents for the viewer. Same shape as `FileContent` in src-tauri/src/files.rs. */
export type FileContent =
  /** `version` fingerprints the bytes on disk; send it back when saving to detect changes made meanwhile. */
  | { kind: "text"; path: string; text: string; version: string }
  /** Not UTF-8 text (an image, an archive, ...); the bytes are not sent. */
  | { kind: "binary"; path: string; size: number }
  | { kind: "tooLarge"; path: string; size: number; limit: number };
