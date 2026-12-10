import type { LanguageServer } from "@/shared/types";

export type CustomServerForm = {
  name: string;
  command: string;
  /** Arguments as typed, separated by spaces; quotes keep a part with spaces together. */
  args: string;
  /** The LSP language id, e.g. `ruby`. */
  languageId: string;
  /** File extensions as typed, e.g. `rb, rake`. */
  extensions: string;
};

/** Splits typed arguments on spaces, keeping `"quoted parts"` and `'quoted parts'` whole. */
export function splitArgs(text: string): string[] {
  return [...text.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((match) => match[1] ?? match[2] ?? match[3] ?? "");
}

/** Extensions from `rb, .rake  erb`: lowercase, no dots, no duplicates. */
export function parseExtensions(text: string): string[] {
  const all = text
    .split(/[\s,]+/)
    .map((part) => part.replace(/^\./, "").toLowerCase())
    .filter((part) => part !== "");
  return [...new Set(all)];
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** What is wrong with the form, in words for the user; `null` when it can be saved. */
export function customServerProblem(form: CustomServerForm): string | null {
  if (form.name.trim() === "") return "Give the server a name.";
  if (form.command.trim() === "") return "Enter the command that starts the server.";
  if (!/^[A-Za-z0-9_-]+$/.test(form.languageId.trim())) return "The language id is letters, digits, - or _, like ruby.";
  const extensions = parseExtensions(form.extensions);
  if (extensions.length === 0) return "Add at least one file extension, like rb.";
  if (!extensions.every((extension) => /^[a-z0-9_-]+$/.test(extension)))
    return "Write extensions without dots, like rb.";
  return null;
}

/** The server for a valid form, with an id that no existing server uses. */
export function buildCustomServer(form: CustomServerForm, takenIds: readonly string[]): LanguageServer {
  const base = `custom-${slug(form.name) || "server"}`;
  let id = base;
  for (let n = 2; takenIds.includes(id); n += 1) id = `${base}-${String(n)}`;
  return {
    id,
    name: form.name.trim(),
    command: form.command.trim(),
    args: splitArgs(form.args),
    languages: [{ id: form.languageId.trim(), extensions: parseExtensions(form.extensions) }],
    installHint: null,
  };
}
