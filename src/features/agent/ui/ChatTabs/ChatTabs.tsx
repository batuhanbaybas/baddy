import { useState } from "react";
import { Plus } from "lucide-react";
import { agentActivity } from "@/features/agent/lib/activity";
import { useChatActions, useWorkspaceChats } from "@/features/agent/model/chats";
import { useDeleteChat } from "@/features/agent/model/useSendAgentMessage";
import { Button, Dialog, DialogForm, IconTooltip, TabStrip } from "@/shared/ui";

/**
 * The workspace's chats as tabs, with a "New chat" button. Every chat is its own conversation with its own agent
 * session in the same project folder; a chat that is working or waiting for an answer is marked with a dot.
 * Closing a tab deletes the chat, so it asks first.
 */
export function ChatTabs({ workspaceId }: { workspaceId: string }) {
  const { chats, activeId } = useWorkspaceChats(workspaceId);
  const { create, select } = useChatActions();
  const deleteChat = useDeleteChat(workspaceId);
  const [closing, setClosing] = useState<string | null>(null);
  const closingChat = chats.find((chat) => chat.id === closing);

  return (
    <div className="flex min-w-0 flex-1 items-center justify-end gap-1">
      <div className="min-w-0 flex-1">
        <TabStrip
          label="Chats"
          items={chats.map((chat) => ({
            id: chat.id,
            label: agentActivity(chat.conversation) === "idle" ? chat.title : `● ${chat.title}`,
            title: chat.title,
          }))}
          selectedId={activeId}
          onSelect={(id) => {
            select(workspaceId, id);
          }}
          onClose={setClosing}
        />
      </div>
      <IconTooltip label="New chat" shortcut="Mod-t">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="New chat"
          onPress={() => {
            create(workspaceId);
          }}
        >
          <Plus aria-hidden />
        </Button>
      </IconTooltip>
      <Dialog
        isOpen={closingChat !== undefined}
        onOpenChange={(open) => {
          if (!open) setClosing(null);
        }}
      >
        <DialogForm
          title={`Delete “${closingChat?.title ?? "this chat"}”?`}
          description="The chat is removed and its agent stops. Files in your project are not changed."
          submitLabel="Delete chat"
          submitVariant="destructive"
          onSubmit={() => {
            if (closing !== null) deleteChat.mutate(closing);
            setClosing(null);
          }}
        />
      </Dialog>
    </div>
  );
}
