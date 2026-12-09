import type { ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/primitives";

export type TabbedPanelTab = {
  id: string;
  label: string;
  content: ReactNode;
};

export type TabbedPanelProps = {
  /** Accessible name of the tab list, e.g. "Sidebar views". */
  label: string;
  tabs: readonly TabbedPanelTab[];
  /** Initially selected tab (uncontrolled); defaults to the first. */
  defaultTabId?: string;
  /** Optional controls at the right side of the header (icon buttons), like `Panel`'s actions. */
  actions?: ReactNode;
};

/**
 * A full-height side pane like `Panel`, but its header switches between views (e.g. "Changes" | "Files").
 * Each view keeps its own scroll area; hidden views are unmounted.
 */
export function TabbedPanel({ label, tabs, defaultTabId, actions }: TabbedPanelProps) {
  return (
    <Tabs
      {...(defaultTabId === undefined ? {} : { defaultSelectedKey: defaultTabId })}
      className="flex h-full min-h-0 flex-col gap-0 bg-sidebar text-sidebar-foreground"
    >
      <div data-tauri-drag-region className="flex h-12 shrink-0 items-center justify-between gap-2 border-b px-2">
        <TabsList aria-label={label} variant="line" className="h-8">
          {tabs.map((tab) => (
            <TabsTrigger key={tab.id} id={tab.id} className="px-2 text-xs">
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      </div>
      {tabs.map((tab) => (
        <TabsContent key={tab.id} id={tab.id} className="flex min-h-0 flex-col overflow-auto">
          {tab.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
