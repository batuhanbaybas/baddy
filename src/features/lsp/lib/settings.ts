import type { LanguageServer, LanguageServerEntry } from "@/shared/types";

/** What is saved: the ids that are turned on and the servers the user added. */
export type ServerSettings = { enabled: string[]; custom: LanguageServer[] };

/** Code help is on when any server is allowed to run. */
export function isCodeHelpOn(entries: readonly LanguageServerEntry[]): boolean {
  return entries.some((entry) => entry.enabled);
}

/** One switch for everything: on allows the built-in servers, off allows none. */
export function codeHelpSettings(entries: readonly LanguageServerEntry[], on: boolean): ServerSettings {
  const builtin = entries.filter((entry) => entry.builtin);
  return { enabled: on ? builtin.map((entry) => entry.server.id) : [], custom: [] };
}

/** The extensions a server handles, for a row: `.ts .tsx .js`. */
export function extensionsLabel(server: LanguageServer): string {
  return server.languages.flatMap((language) => language.extensions.map((extension) => `.${extension}`)).join(" ");
}
