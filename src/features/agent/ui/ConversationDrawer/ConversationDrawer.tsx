import { ChevronDown, ChevronUp, MessageSquare, Minimize2, Maximize2 } from "lucide-react";
import { lastAgentLine } from "@/features/agent/lib/drawer";
import { useConversation, useWorkspaceChats } from "@/features/agent/model/chats";
import { useConversationDrawer } from "@/features/agent/model/drawer";
import { AgentActivity } from "@/features/agent/ui/AgentActivity";
import { ConversationView } from "@/features/agent/ui/ConversationView";
import { cn } from "@/shared/lib";
import { Button, IconTooltip } from "@/shared/ui";

export type ConversationDrawerProps = {
  workspaceId: string | null;
  /** The shortcut that toggles the drawer, in `aria-keyshortcuts` notation. */
  keyShortcuts?: string;
};

/**
 * The conversation with the agent above the message box, for when a file is open and the center shows code:
 * a bar with the agent's latest words that opens into the whole conversation. What the agent is waiting for
 * (a permission) or doing (working, Stop) stays right under the bar, open or closed.
 */
export function ConversationDrawer({ workspaceId, keyShortcuts }: ConversationDrawerProps) {
  const conversation = useConversation(workspaceId);
  const hasOtherChats = useWorkspaceChats(workspaceId).chats.length > 1;
  const { isOpen, isExpanded, toggle, toggleExpanded } = useConversationDrawer(workspaceId);
  // An empty chat has nothing to show, unless there are other chats to go back to.
  if (conversation.entries.length === 0 && !hasOtherChats) return <AgentActivity workspaceId={workspaceId} />;
  const Chevron = isOpen ? ChevronDown : ChevronUp;
  const Expand = isExpanded ? Minimize2 : Maximize2;
  const expandLabel = isExpanded ? "Back to the file" : "Full screen";
  const summary = lastAgentLine(conversation);

  return (
    <div className={cn("flex flex-col gap-2", isExpanded && "min-h-0 flex-1")}>
      <section
        aria-label="Conversation with the agent"
        className={cn("flex flex-col overflow-hidden rounded-xl border bg-card", isExpanded && "min-h-0 flex-1")}
      >
        <div className="flex items-center pr-1">
          <Button
            variant="ghost"
            size="sm"
            className="min-w-0 flex-1 justify-start rounded-none"
            aria-expanded={isOpen}
            {...(keyShortcuts === undefined ? {} : { "aria-keyshortcuts": keyShortcuts })}
            onPress={toggle}
          >
            <MessageSquare aria-hidden />
            <span className="shrink-0 font-medium">Conversation</span>
            {!isOpen && summary !== null && (
              <span className="min-w-0 flex-1 truncate text-left font-normal text-muted-foreground">{summary}</span>
            )}
            <Chevron aria-hidden className="ml-auto shrink-0" />
          </Button>
          <IconTooltip label={expandLabel}>
            <Button variant="ghost" size="icon-xs" aria-label={expandLabel} onPress={toggleExpanded}>
              <Expand aria-hidden />
            </Button>
          </IconTooltip>
        </div>
        {isOpen && (
          <div className={cn("flex flex-col border-t", isExpanded ? "min-h-0 flex-1" : "max-h-[40vh]")}>
            <ConversationView conversation={conversation} />
          </div>
        )}
      </section>
      <AgentActivity workspaceId={workspaceId} />
    </div>
  );
}
