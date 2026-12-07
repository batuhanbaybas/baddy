import { useRef, type ReactNode } from "react";
import { UNSAFE_PortalProvider } from "react-aria";
import type { AccentColor } from "@/shared/lib";

export type ThemeProps = {
  /** Accent ("brand") color for this subtree: drives `primary`, `ring`, `accent`, selection and cursor tokens. */
  accentColor: AccentColor;
  children: ReactNode;
};

/**
 * Applies theme settings to its subtree, like Radix Themes' `<Theme>`: wrap the app once at the root, and
 * nest another `Theme` to recolor a part of it. It sets `data-accent-color`, which global.css turns into the
 * brand tokens. The wrapper is `display: contents`, so it does not affect layout, and overlays (popovers,
 * menus, tooltips) are portaled into it so they pick up the same accent.
 */
export function Theme({ accentColor, children }: ThemeProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={rootRef} data-slot="theme" data-accent-color={accentColor} className="contents">
      <UNSAFE_PortalProvider getContainer={() => rootRef.current}>{children}</UNSAFE_PortalProvider>
    </div>
  );
}
