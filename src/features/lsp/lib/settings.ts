import type { LanguageServer, LanguageServerEntry } from "@/shared/types";

/** What is saved: the ids that are turned on and the servers the user added. */
export type ServerSettings = { enabled: string[]; custom: LanguageServer[] };

function currentSettings(entries: readonly LanguageServerEntry[]): ServerSettings {
  return {
    enabled: entries.filter((entry) => entry.enabled).map((entry) => entry.server.id),
    custom: entries.filter((entry) => !entry.builtin).map((entry) => entry.server),
  };
}

/** The settings with one server turned on or off. */
export function withEnabled(entries: readonly LanguageServerEntry[], id: string, enabled: boolean): ServerSettings {
  const settings = currentSettings(entries);
  const others = settings.enabled.filter((candidate) => candidate !== id);
  return { ...settings, enabled: enabled ? [...others, id] : others };
}

/** The settings with a server of the user's own added (and turned on: they just asked for it). */
export function withCustomServer(entries: readonly LanguageServerEntry[], server: LanguageServer): ServerSettings {
  const settings = currentSettings(entries);
  return { enabled: [...settings.enabled, server.id], custom: [...settings.custom, server] };
}

/** The settings without a server the user added. */
export function withoutCustomServer(entries: readonly LanguageServerEntry[], id: string): ServerSettings {
  const settings = currentSettings(entries);
  return {
    enabled: settings.enabled.filter((candidate) => candidate !== id),
    custom: settings.custom.filter((server) => server.id !== id),
  };
}

/** The extensions a server handles, for a row: `.ts .tsx .js`. */
export function extensionsLabel(server: LanguageServer): string {
  return server.languages.flatMap((language) => language.extensions.map((extension) => `.${extension}`)).join(" ");
}
