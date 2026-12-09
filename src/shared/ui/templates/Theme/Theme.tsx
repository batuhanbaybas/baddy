import { useRef, type CSSProperties, type ReactNode } from "react";
import { UNSAFE_PortalProvider } from "react-aria";
import type { AccentColor } from "@/shared/lib";

/** `CSSProperties` has no custom properties, so the one assertion lives here. */
function editorFontSizeStyle(pixels: number): CSSProperties {
  // as: React accepts any `--*` key at runtime; the type only lacks an index signature for them.
  return { "--editor-font-size": `${String(pixels)}px` } as CSSProperties;
}

export type ThemeProps = {
  /** Accent ("brand") color for this subtree: drives `primary`, `ring`, `accent`, selection and cursor tokens. */
  accentColor: AccentColor;
  /** Text size of code in the editor and diffs, in pixels (`--editor-font-size`). */
  editorFontSize?: number;
  children: ReactNode;
};

/**
 * Applies theme settings to its subtree, like Radix Themes' `<Theme>`: wrap the app once at the root, and
 * nest another `Theme` to recolor a part of it. It sets `data-accent-color`, which global.css turns into the
 * brand tokens. The wrapper is `display: contents`, so it does not affect layout, and overlays (popovers,
 * menus, tooltips) are portaled into it so they pick up the same accent.
 */
export function Theme({ accentColor, editorFontSize, children }: ThemeProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={rootRef}
      data-slot="theme"
      data-accent-color={accentColor}
      // A dynamic value from the user's settings, so it cannot be a utility class.
      style={editorFontSize === undefined ? undefined : editorFontSizeStyle(editorFontSize)}
      className="contents"
    >
      <UNSAFE_PortalProvider getContainer={() => rootRef.current}>{children}</UNSAFE_PortalProvider>
    </div>
  );
}
