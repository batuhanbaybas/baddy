import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { agentActivity } from "@/features/agent/lib/activity";
import { newChatBlockedReason } from "@/features/agent/lib/chats";
import { useChatActions, useWorkspaceChats } from "@/features/agent/model/chats";
import { useDeleteChat } from "@/features/agent/model/useSendAgentMessage";
import { ActionMenu, Dialog, DialogForm, IconTooltip, NavMenuItem, SelectableList } from "@/shared/ui";

/**
 * The workspace's chats in the sidebar: a "New chat" row, and the list of chats once there is more than one
 * (a single chat is just the workspace, so nothing extra is shown). Every chat is its own conversation with
 * its own agent session in the same project folder; a chat that is working or waiting for an answer has a dot.
 * Deleting a chat asks first.
 */
export function ChatList({ workspaceId }: { workspaceId: string }) {
  const { chats, activeId } = useWorkspaceChats(workspaceId);
  const { create, select } = useChatActions();
  const deleteChat = useDeleteChat(workspaceId);
  const [closing, setClosing] = useState<string | null>(null);
  const blockedReason = newChatBlockedReason({ chats, activeId });
  const newChatItem = (
    <NavMenuItem
      icon={<Plus aria-hidden />}
      label="New chat"
      aria-keyshortcuts="Meta+T Control+T"
      isDisabled={blockedReason !== null}
      onPress={() => {
        create(workspaceId);
      }}
      className="text-muted-foreground"
    />
  );
  const closingChat = chats.find((chat) => chat.id === closing);

  const actionsFor = (id: string) => [
    {
      id: "delete",
      label: "Delete chat",
      icon: <Trash2 aria-hidden />,
      variant: "destructive" as const,
      onAction: () => {
        // A chat with nothing in it is not worth a question.
        if (chats.find((chat) => chat.id === id)?.conversation.entries.length === 0) deleteChat.mutate(id);
        else setClosing(id);
      },
    },
  ];

  return (
    <div className="flex flex-col gap-0.5 pl-3">
      {chats.length > 1 && (
        <SelectableList
          label="Chats"
          renderIcon={() => null}
          items={chats.map((chat) => ({ id: chat.id, label: chat.title }))}
          selectedId={activeId}
          onSelect={(id) => {
            select(workspaceId, id);
          }}
          renderEnd={(item) => {
            const chat = chats.find((candidate) => candidate.id === item.id);
            return chat !== undefined && agentActivity(chat.conversation) !== "idle" ? (
              <span aria-label="Working" className="size-2 rounded-full bg-primary" />
            ) : null;
          }}
          renderActions={(item) => (
            <ActionMenu label={`Chat actions for ${item.label}`} actions={actionsFor(item.id)} />
          )}
          contextActions={(item) => actionsFor(item.id)}
          className="p-0"
        />
      )}
      {blockedReason === null ? (
        newChatItem
      ) : (
        // A disabled button gets no pointer events, so the tooltip hangs on a wrapper that explains why.
        <IconTooltip label={blockedReason} placement="right">
          <span className="block">{newChatItem}</span>
        </IconTooltip>
      )}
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
