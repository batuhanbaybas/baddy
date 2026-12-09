import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/shared/ui/primitives";

export type PageLayoutProps = {
  title: string;
  /** One or two plain sentences under the title: what the page is for. */
  description?: string;
  /** Where the back button goes, e.g. "Back to workspace". */
  backLabel: string;
  onBack: () => void;
  children: ReactNode;
};

/**
 * A full-window page (settings-like screens that are not part of the workbench): a quiet back link that stays
 * in view (a blurred bar pinned to the top), a large title with its description, then the content. The page
 * scrolls and is centered on wide windows.
 * Put a `Grid` inside the body.
 */
export function PageLayout({ title, description, backLabel, onBack, children }: PageLayoutProps) {
  return (
    <main className="h-dvh min-h-0 overflow-auto bg-background text-foreground">
      <nav aria-label="Page" className="sticky top-0 z-10 bg-background/80 backdrop-blur-md">
        <div className="mx-auto w-full max-w-5xl px-6 py-3">
          <Button variant="ghost" size="sm" className="-ml-2.5 text-muted-foreground" onPress={onBack}>
            <ArrowLeft aria-hidden />
            {backLabel}
          </Button>
        </div>
      </nav>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 pt-2 pb-12">
        <header className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="max-w-prose text-sm text-muted-foreground">{description}</p>}
        </header>
        {children}
      </div>
    </main>
  );
}
