import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { agentActivity } from "@/features/agent/lib/activity";
import { useChatActions, useWorkspaceChats } from "@/features/agent/model/chats";
import { useDeleteChat } from "@/features/agent/model/useSendAgentMessage";
import { ActionMenu, Dialog, DialogForm, NavMenuItem, SelectableList } from "@/shared/ui";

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
  const closingChat = chats.find((chat) => chat.id === closing);

  const actionsFor = (id: string) => [
    {
      id: "delete",
      label: "Delete chat",
      icon: <Trash2 aria-hidden />,
      variant: "destructive" as const,
      onAction: () => {
        setClosing(id);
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
      <NavMenuItem
        icon={<Plus aria-hidden />}
        label="New chat"
        aria-keyshortcuts="Meta+T Control+T"
        onPress={() => {
          create(workspaceId);
        }}
        className="text-muted-foreground"
      />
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
