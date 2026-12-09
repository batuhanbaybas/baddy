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
 * A full-window page (settings-like screens that are not part of the workbench): a quiet back link, a large
 * title with its description, then the content. The whole page scrolls and is centered on wide windows.
 * Put a `Grid` inside the body.
 */
export function PageLayout({ title, description, backLabel, onBack, children }: PageLayoutProps) {
  return (
    <main className="h-dvh min-h-0 overflow-auto bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 pt-4 pb-12">
        <nav aria-label="Page">
          <Button variant="ghost" size="sm" className="-ml-2.5 text-muted-foreground" onPress={onBack}>
            <ArrowLeft aria-hidden />
            {backLabel}
          </Button>
        </nav>
        <header className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="max-w-prose text-sm text-muted-foreground">{description}</p>}
        </header>
        {children}
      </div>
    </main>
  );
}
