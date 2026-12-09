import { useEffect, useRef } from "react";
import { CircleAlert, Info } from "lucide-react";
import type { Conversation, ConversationEntry } from "@/features/agent/lib/conversation";
import { useOpenLink } from "@/features/agent/model/useOpenLink";
import { ToolCallRow } from "@/features/agent/ui/ToolCallRow";
import { cn } from "@/shared/lib";
import { Markdown } from "@/shared/ui";

function Entry({ entry, onOpenLink }: { entry: ConversationEntry; onOpenLink: (href: string) => void }) {
  switch (entry.kind) {
    case "user":
      return (
        <li className="ml-auto max-w-[85%] rounded-xl bg-primary/10 px-3 py-2 text-sm whitespace-pre-wrap">
          {entry.text}
        </li>
      );
    case "agent":
      return (
        <li>
          <Markdown text={entry.text} onOpenLink={onOpenLink} className="text-sm" />
        </li>
      );
    case "thought":
      return (
        <li>
          <Markdown text={entry.text} onOpenLink={onOpenLink} className="text-sm text-muted-foreground italic" />
        </li>
      );
    case "tool":
      return <ToolCallRow title={entry.title} kind={entry.toolKind} status={entry.status} content={entry.content} />;
    case "plan":
      return (
        <li className="rounded-md border px-3 py-2 text-sm">
          <ul className="flex flex-col gap-1">
            {entry.entries.map((item) => (
              <li
                key={item.content}
                className={cn(item.status === "completed" && "text-muted-foreground line-through")}
              >
                <span className="sr-only">{item.status === "completed" ? "Done: " : "To do: "}</span>
                {item.content}
              </li>
            ))}
          </ul>
        </li>
      );
    case "permission": {
      if (entry.answer === null) return null; // The question itself is asked above the message box.
      const chosen = entry.options.find((option) => option.optionId === entry.answer?.optionId);
      return (
        <li className="text-xs text-muted-foreground">
          {chosen ? `${chosen.name}: ` : "Refused: "}
          {entry.title ?? "a request"}
        </li>
      );
    }
    case "notice":
      return (
        <li
          role={entry.tone === "error" ? "alert" : "status"}
          className={cn(
            "flex items-start gap-2 text-sm [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0",
            entry.tone === "error" ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {entry.tone === "error" ? <CircleAlert aria-hidden /> : <Info aria-hidden />}
          {entry.text}
        </li>
      );
  }
}

/** The conversation with the agent: what the user asked, what the agent said and did, in order. */
export function ConversationView({ conversation }: { conversation: Conversation }) {
  const openLink = useOpenLink();
  const scroller = useRef<HTMLDivElement>(null);
  // Follow the newest entry by moving only this list: `scrollIntoView` would also scroll every ancestor,
  // which shifts the whole app out of place.
  useEffect(() => {
    const list = scroller.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [conversation.entries]);

  return (
    <div ref={scroller} className="h-full min-h-0 overflow-auto">
      <ul aria-label="Conversation" data-selectable className="flex flex-col gap-3 p-4">
        {conversation.entries.map((entry) => (
          <Entry key={entry.id} entry={entry} onOpenLink={openLink} />
        ))}
      </ul>
    </div>
  );
}
