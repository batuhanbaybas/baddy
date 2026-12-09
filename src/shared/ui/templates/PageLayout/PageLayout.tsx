import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/shared/ui/primitives";

export type PageLayoutProps = {
  title: string;
  /** Where the back button goes, e.g. "Back to workspace". */
  backLabel: string;
  onBack: () => void;
  children: ReactNode;
};

/**
 * A full-window page (settings-like screens that are not part of the workbench): a header with a back button
 * and the title, and a scrollable body that is centered on wide windows. Put a `Grid` inside the body.
 */
export function PageLayout({ title, backLabel, onBack, children }: PageLayoutProps) {
  return (
    <div className="flex h-dvh min-h-0 flex-col bg-background text-foreground">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
        <Button variant="ghost" size="sm" onPress={onBack}>
          <ArrowLeft aria-hidden />
          {backLabel}
        </Button>
        <h1 className="text-sm font-medium">{title}</h1>
      </header>
      <main className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto w-full max-w-5xl p-6">{children}</div>
      </main>
    </div>
  );
}
