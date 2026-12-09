/**
 * In the release app the webview's own right-click menu ("Reload", "Inspect"...) is not offered, like in any
 * native app; fields and the code editor keep theirs (copy, paste, spell check). Development keeps it, so
 * the inspector stays reachable.
 */
export function suppressWebContextMenu(): void {
  if (import.meta.env.DEV) return;
  document.addEventListener("contextmenu", (event) => {
    const target = event.target;
    const keepsMenu =
      target instanceof Element && target.closest("input, textarea, [contenteditable='true'], .cm-editor");
    if (!keepsMenu) event.preventDefault();
  });
}
