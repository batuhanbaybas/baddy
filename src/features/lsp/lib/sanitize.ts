import DOMPurify from "dompurify";

/**
 * Cleans the HTML made from a language server's documentation before it is shown. A server (or a package whose
 * docs it prints) could put scripts or event handlers in it, so only plain markup gets through.
 */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html);
}
