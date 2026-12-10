import type { LanguageServer, LanguageServerEntry } from "@/shared/types";

export type ServerMatch = {
  server: LanguageServer;
  /** The LSP language id to open the file with. */
  languageId: string;
};

/** The lowercase extension of a file name without the dot (`a.test.ts` → `ts`), or `null` when it has none. */
export function extensionOf(path: string): string | null {
  const name = path.slice(path.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  return dot <= 0 || dot === name.length - 1 ? null : name.slice(dot + 1).toLowerCase();
}

/**
 * The server that should read this file: one the user turned on, whose program is installed and that lists the
 * file's extension. Servers the user added win over built-in ones.
 */
export function serverForPath(entries: readonly LanguageServerEntry[], path: string): ServerMatch | null {
  const extension = extensionOf(path);
  if (extension === null) return null;
  const usable = entries.filter((entry) => entry.enabled && entry.installed);
  for (const entry of [...usable.filter((e) => !e.builtin), ...usable.filter((e) => e.builtin)]) {
    const language = entry.server.languages.find((candidate) => candidate.extensions.includes(extension));
    if (language) return { server: entry.server, languageId: language.id };
  }
  return null;
}
