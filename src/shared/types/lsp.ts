/** Same shapes as src-tauri/src/lsp (camelCase). */

/** One language a server handles: its LSP language id and the file extensions (no dot) it applies to. */
export type ServerLanguage = {
  id: string;
  extensions: string[];
};

export type LanguageServer = {
  id: string;
  name: string;
  /** The program to run. */
  command: string;
  args: string[];
  languages: ServerLanguage[];
  /** How to install it; only built-in servers have one. */
  installHint: string | null;
};

/** A server as Settings shows it. */
export type LanguageServerEntry = {
  server: LanguageServer;
  /** `true` for a built-in server, `false` for one the user added. */
  builtin: boolean;
  /** The user allowed it to run on their projects. */
  enabled: boolean;
  /** Its program was found on this computer. */
  installed: boolean;
};

/** What a running server tells the webview. */
export type LanguageServerEvent = { kind: "message"; json: string } | { kind: "exited"; message: string };
