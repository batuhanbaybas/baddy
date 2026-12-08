import type { LanguageSupport } from "@codemirror/language";

/** Languages the editor can highlight. Anything else is shown as plain text. */
export type LanguageId =
  "javascript" | "jsx" | "typescript" | "tsx" | "json" | "css" | "html" | "markdown" | "python" | "rust";

const byExtension: Readonly<Record<string, LanguageId>> = {
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  jsx: "jsx",
  ts: "typescript",
  mts: "typescript",
  cts: "typescript",
  tsx: "tsx",
  json: "json",
  jsonc: "json",
  css: "css",
  html: "html",
  htm: "html",
  md: "markdown",
  mdx: "markdown",
  py: "python",
  pyi: "python",
  rs: "rust",
};

/** The language for a file path (by extension, case-insensitive), or `null` for plain text. */
export function languageIdForPath(path: string): LanguageId | null {
  const fileName = path.slice(path.lastIndexOf("/") + 1);
  const dot = fileName.lastIndexOf(".");
  // No extension, or a dotfile such as `.gitignore`.
  if (dot <= 0) return null;
  return byExtension[fileName.slice(dot + 1).toLowerCase()] ?? null;
}

// Lazy, so a language's parser is only downloaded when a file of that language is opened.
const loaders: Readonly<Record<LanguageId, () => Promise<LanguageSupport>>> = {
  javascript: () => import("@codemirror/lang-javascript").then((m) => m.javascript()),
  jsx: () => import("@codemirror/lang-javascript").then((m) => m.javascript({ jsx: true })),
  typescript: () => import("@codemirror/lang-javascript").then((m) => m.javascript({ typescript: true })),
  tsx: () => import("@codemirror/lang-javascript").then((m) => m.javascript({ typescript: true, jsx: true })),
  json: () => import("@codemirror/lang-json").then((m) => m.json()),
  css: () => import("@codemirror/lang-css").then((m) => m.css()),
  html: () => import("@codemirror/lang-html").then((m) => m.html()),
  markdown: () => import("@codemirror/lang-markdown").then((m) => m.markdown()),
  python: () => import("@codemirror/lang-python").then((m) => m.python()),
  rust: () => import("@codemirror/lang-rust").then((m) => m.rust()),
};

export function loadLanguage(id: LanguageId): Promise<LanguageSupport> {
  return loaders[id]();
}
