/** Pure logic for the files a workspace has open as tabs (project-relative paths, in tab order). */

/** Adds `path` at the end unless it is already open; returns the same array when nothing changes. */
export function openFile(paths: readonly string[], path: string): readonly string[] {
  return paths.includes(path) ? paths : [...paths, path];
}

export type ClosedFile = {
  paths: readonly string[];
  /** The tab to show after closing, or `null` when no tab is left. Only meaningful if `path` was the open one. */
  next: string | null;
};

/** Removes `path`; the neighbour on the right takes its place (or the one on the left, for the last tab). */
export function closeFile(paths: readonly string[], path: string): ClosedFile {
  const index = paths.indexOf(path);
  if (index === -1) return { paths, next: paths[0] ?? null };
  const remaining = paths.filter((candidate) => candidate !== path);
  return { paths: remaining, next: remaining[index] ?? remaining[index - 1] ?? null };
}

export type FileTab = {
  path: string;
  /** What the tab shows: the file name, with parent folders added only when two open files share a name. */
  label: string;
};

/** `src/a/index.ts` and `src/b/index.ts` become `a/index.ts` and `b/index.ts`; unique names stay short. */
export function tabLabels(paths: readonly string[]): FileTab[] {
  // Every tab starts with its file name and gains one parent folder per round until no two read the same.
  const entries = paths.map((path) => ({ path, segments: path.split("/"), depth: 1 }));
  const labelOf = ({ segments, depth }: (typeof entries)[number]): string => segments.slice(-depth).join("/");

  // Terminates: a depth only grows up to the number of segments of its own path.
  let changed = true;
  while (changed) {
    changed = false;
    const labels = entries.map(labelOf);
    entries.forEach((entry, index) => {
      const clashes = labels.some((label, other) => other !== index && label === labels[index]);
      if (clashes && entry.depth < entry.segments.length) {
        entry.depth += 1;
        changed = true;
      }
    });
  }
  return entries.map((entry) => ({ path: entry.path, label: labelOf(entry) }));
}
