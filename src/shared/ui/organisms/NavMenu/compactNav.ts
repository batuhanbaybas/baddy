import { createContext, use } from "react";

export const CompactNavContext = createContext(false);

/** Whether the sidebar around the menu is collapsed to a rail: menu items then show only their icons. */
export function useCompactNav(): boolean {
  return use(CompactNavContext);
}
