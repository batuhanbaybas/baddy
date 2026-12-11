import { LoaderCircle, ShieldQuestion, Square } from "lucide-react";
import { isAllowing, pendingPermission } from "@/features/agent/lib/conversation";
import { useActiveChatId, useConversation } from "@/features/agent/model/chats";
import { useAnswerPermission, useCancelTurn } from "@/features/agent/model/useSendAgentMessage";
import { Button } from "@/shared/ui";

/**
 * What the agent is doing right now, above the message box so it is visible on every screen: the permission
 * it is waiting for (the user decides each one) or a "working" line with a Stop button.
 */
export function AgentActivity({ workspaceId }: { workspaceId: string | null }) {
  const conversation = useConversation(workspaceId);
  const chatId = useActiveChatId(workspaceId) ?? "";
  const answer = useAnswerPermission(chatId);
  const cancel = useCancelTurn(chatId);
  if (workspaceId === null || conversation.status !== "running") return null;
  const request = pendingPermission(conversation);

  if (request) {
    return (
      <section
        aria-label="Permission needed"
        className="flex flex-col gap-2 rounded-xl border border-primary/40 bg-card p-3"
      >
        <div className="flex items-start gap-2 text-sm [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0">
          <ShieldQuestion aria-hidden className="text-primary" />
          <p className="min-w-0 break-words">
            <span className="font-medium">The agent wants to:</span> {request.title ?? "do something"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {request.options.map((option) => (
            <Button
              key={option.optionId}
              size="sm"
              variant={option.kind === "allowOnce" ? "default" : "outline"}
              onPress={() => {
                answer.mutate({ requestId: request.id, optionId: option.optionId });
              }}
            >
              {option.name}
            </Button>
          ))}
          {!request.options.some((option) => !isAllowing(option)) && (
            <Button
              size="sm"
              variant="outline"
              onPress={() => {
                answer.mutate({ requestId: request.id, optionId: null });
              }}
            >
              Refuse
            </Button>
          )}
        </div>
      </section>
    );
  }

  return (
    <div role="status" className="flex items-center gap-2 px-1 text-sm text-muted-foreground">
      <LoaderCircle aria-hidden className="size-4 animate-spin" />
      <span className="flex-1">The agent is working…</span>
      <Button
        size="sm"
        variant="outline"
        isDisabled={cancel.isPending}
        onPress={() => {
          cancel.mutate();
        }}
      >
        <Square aria-hidden />
        Stop
      </Button>
    </div>
  );
}
