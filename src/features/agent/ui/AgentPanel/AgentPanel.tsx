import { Sparkles } from "lucide-react";
import { useConversation } from "@/features/agent/model/chats";
import { ChatTabs } from "@/features/agent/ui/ChatTabs";
import { ConversationView } from "@/features/agent/ui/ConversationView";
import { EmptyState, Panel } from "@/shared/ui";

/** Center pane: the shown chat's conversation with the agent, or a hint on what to write when it has not started. */
export function AgentPanel({ workspaceId }: { workspaceId: string | null }) {
  const conversation = useConversation(workspaceId);
  const hasConversation = conversation.entries.length > 0;

  return (
    <Panel title="Agent" actions={workspaceId !== null && <ChatTabs workspaceId={workspaceId} />}>
      {hasConversation ? (
        <ConversationView conversation={conversation} />
      ) : (
        <EmptyState
          icon={<Sparkles aria-hidden />}
          title="Tell the agent what to do"
          description="Your instructions and review feedback for the agent will be written here."
        />
      )}
    </Panel>
  );
}
