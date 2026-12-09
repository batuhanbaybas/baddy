import { useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import { useConversation } from "@/features/agent/model/conversations";
import { useNewConversation } from "@/features/agent/model/useSendAgentMessage";
import { ConversationView } from "@/features/agent/ui/ConversationView";
import { Button, Dialog, DialogForm, EmptyState, Panel } from "@/shared/ui";

/** Center pane: the conversation with the agent, or a hint on what to write when it has not started. */
export function AgentPanel({ workspaceId }: { workspaceId: string | null }) {
  const conversation = useConversation(workspaceId);
  const reset = useNewConversation(workspaceId ?? "");
  const [isConfirming, setIsConfirming] = useState(false);
  const hasConversation = conversation.entries.length > 0;

  return (
    <Panel
      title="Agent"
      actions={
        hasConversation && (
          <Button
            variant="ghost"
            size="xs"
            isDisabled={conversation.status === "running"}
            onPress={() => {
              setIsConfirming(true);
            }}
          >
            <RotateCcw aria-hidden />
            New conversation
          </Button>
        )
      }
    >
      {hasConversation ? (
        <ConversationView conversation={conversation} />
      ) : (
        <EmptyState
          icon={<Sparkles aria-hidden />}
          title="Tell the agent what to do"
          description="Your instructions and review feedback for the agent will be written here."
        />
      )}
      <Dialog isOpen={isConfirming} onOpenChange={setIsConfirming}>
        <DialogForm
          title="Start a new conversation?"
          description="The conversation is cleared and the agent forgets it. Files in your project are not changed."
          submitLabel="New conversation"
          submitVariant="destructive"
          onSubmit={() => {
            reset.mutate();
            setIsConfirming(false);
          }}
        />
      </Dialog>
    </Panel>
  );
}
