import { ChevronDown, ChevronUp, MessageSquare } from "lucide-react";
import { lastAgentLine } from "@/features/agent/lib/drawer";
import { useConversation, useWorkspaceChats } from "@/features/agent/model/chats";
import { useConversationDrawer } from "@/features/agent/model/drawer";
import { AgentActivity } from "@/features/agent/ui/AgentActivity";
import { ChatTabs } from "@/features/agent/ui/ChatTabs";
import { ConversationView } from "@/features/agent/ui/ConversationView";
import { Button } from "@/shared/ui";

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
  const { isOpen, toggle } = useConversationDrawer(workspaceId);
  // An empty chat has nothing to show, unless there are other chats to go back to.
  if (conversation.entries.length === 0 && !hasOtherChats) return <AgentActivity workspaceId={workspaceId} />;
  const Chevron = isOpen ? ChevronDown : ChevronUp;
  const summary = lastAgentLine(conversation);

  return (
    <div className="flex flex-col gap-2">
      <section aria-label="Conversation with the agent" className="overflow-hidden rounded-xl border bg-card">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start rounded-none"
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
        {isOpen && (
          <div className="flex max-h-[40vh] flex-col border-t">
            {workspaceId !== null && <ChatTabs workspaceId={workspaceId} />}
            <ConversationView conversation={conversation} />
          </div>
        )}
      </section>
      <AgentActivity workspaceId={workspaceId} />
    </div>
  );
}
