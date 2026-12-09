import type { ReactNode } from "react";
import { CompactNavContext } from "./compactNav";

/** Marks a sidebar's menu and content as collapsed (`true`) or open; set by the layout that collapses it. */
export function CompactNavProvider({ compact, children }: { compact: boolean; children: ReactNode }) {
  return <CompactNavContext value={compact}>{children}</CompactNavContext>;
}
