import { Bot } from "lucide-react";

/** Who the agent is: an icon tile, its name and its maker. */
export function AgentHeader({ name, maker }: { name: string; maker: string }) {
  return (
    <header className="flex items-center gap-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Bot aria-hidden className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h2 className="text-lg leading-none font-semibold">{name}</h2>
        <p className="text-sm text-muted-foreground">{maker}</p>
      </div>
    </header>
  );
}
