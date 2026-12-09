const EXTERNAL_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

/** The link's address when it points outside the app (web or mail), else `null`: such links open in the browser. */
export function externalHref(href: string | undefined): string | null {
  if (href === undefined) return null;
  try {
    return EXTERNAL_PROTOCOLS.has(new URL(href).protocol) ? href : null;
  } catch {
    return null; // Relative paths and anchors are not URLs.
  }
}

/** Markdown text reduced to what a reader sees on one line: no markers for emphasis, code, headings or links. */
export function markdownToPlainLine(text: string): string {
  return text
    .replace(/```[^\n]*\n?/g, " ") // code fence lines
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1") // [label](url) and images keep their text
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "") // headings, quotes, list markers
    .replace(/(\*\*|__|~~|`)/g, "")
    .replace(/(^|[\s(])[*_](\S(?:.*?\S)?)[*_](?=$|[\s).,!?:;])/g, "$1$2") // *emphasis*
    .replace(/\s+/g, " ")
    .trim();
}
