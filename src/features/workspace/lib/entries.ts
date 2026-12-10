/** Pure logic for creating and moving files and folders (project-relative, `/`-separated paths). */

export type EntryKind = "file" | "folder";

/** `src/app/main.tsx` → `src/app`; a top-level entry has the root (`""`) as its parent. */
export function parentDir(path: string): string {
  const slash = path.lastIndexOf("/");
  return slash === -1 ? "" : path.slice(0, slash);
}

export function joinPath(dir: string, name: string): string {
  return dir === "" ? name : `${dir}/${name}`;
}

/** Why `name` cannot be used for a new entry next to `siblings`, or `null` when it can. */
export function validateEntryName(name: string, siblings: readonly string[], kind: EntryKind): string | null {
  const trimmed = name.trim();
  if (trimmed === "") return `Enter a ${kind} name.`;
  if (trimmed === "." || trimmed === "..") return "That is not a valid name.";
  if (/[/\\]/.test(trimmed)) return "A name cannot contain / or \\.";
  if (trimmed.length > 255) return "That name is too long.";
  if (siblings.includes(trimmed)) return `A file or folder named "${trimmed}" already exists here.`;
  return null;
}

/** What to tell the user when creating or renaming to `name` failed: a taken name in words, else the error's own text. */
export function entryFailureMessage(error: { kind: string; message: string }, name: string): string {
  return error.kind === "conflict" ? `A file or folder named "${name}" already exists here.` : error.message;
}

/** Whether dragging `from` into the folder `toDir` would change anything and stay valid. */
export function canMoveInto(from: string, toDir: string): boolean {
  if (from === "") return false;
  if (parentDir(from) === toDir) return false;
  return !isInside(toDir, from);
}

/** Where `path` is after `from` was moved to `to`: the entry itself, or anything inside a moved folder. */
export function pathAfterMove(path: string, from: string, to: string): string {
  if (path === from) return to;
  return isInside(path, from) ? `${to}${path.slice(from.length)}` : path;
}

/** The open tabs after `from` was moved to `to`; the same array when none is affected. */
export function moveOpenFiles(paths: readonly string[], from: string, to: string): readonly string[] {
  const moved = paths.map((path) => pathAfterMove(path, from, to));
  return moved.some((path, index) => path !== paths[index]) ? moved : paths;
}

/** Whether `path` is `ancestor` itself or inside it. */
export function isInside(path: string, ancestor: string): boolean {
  return path === ancestor || path.startsWith(`${ancestor}/`);
}

/** The open tabs without `path` and anything inside it; the same array when none is affected. */
export function removeOpenFiles(paths: readonly string[], path: string): readonly string[] {
  const remaining = paths.filter((candidate) => !isInside(candidate, path));
  return remaining.length === paths.length ? paths : remaining;
}
