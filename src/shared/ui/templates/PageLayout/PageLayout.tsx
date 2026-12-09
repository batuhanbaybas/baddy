import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/shared/ui/primitives";
import { TitleBar } from "@/shared/ui/organisms/TitleBar";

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
 * A full-window page (settings-like screens that are not part of the workbench): the window's title bar with a
 * quiet back button (always in view), a large title with its description, then the content. The page body
 * scrolls and is centered on wide windows.
 * Put a `Grid` inside the body.
 */
export function PageLayout({ title, description, backLabel, onBack, children }: PageLayoutProps) {
  return (
    <div className="flex h-dvh min-h-0 flex-col bg-background text-foreground">
      <TitleBar
        leadingInset
        start={
          <Button variant="ghost" size="sm" className="text-muted-foreground" onPress={onBack}>
            <ArrowLeft aria-hidden />
            {backLabel}
          </Button>
        }
      />
      <main className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 pt-4 pb-12">
          <header className="flex flex-col gap-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            {description && <p className="max-w-prose text-sm text-muted-foreground">{description}</p>}
          </header>
          {children}
        </div>
      </main>
    </div>
  );
}
