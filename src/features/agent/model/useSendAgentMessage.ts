import { useMutation } from "@tanstack/react-query";
import {
  answerAgentPermission,
  cancelAgentTurn,
  resetAgentConversation,
  sendAgentMessage,
} from "@/features/agent/api/agents";
import { useChatActions } from "@/features/agent/model/chats";
import type { AgentMessage } from "@/shared/types";

/** A message and the workspace whose chat it belongs to. */
export type OutgoingMessage = { workspaceId: string; request: AgentMessage };

/**
 * Sends a message to the agent. The turn runs until the agent is done (resolves) or fails (rejects with the
 * `AppError` Rust gave); what the agent does meanwhile is applied to the chat the message belongs to, even when
 * the user looks at another chat or workspace by then.
 */
export function useSendAgentMessage() {
  const { start, apply, finish } = useChatActions();
  return useMutation({
    mutationFn: ({ request }: OutgoingMessage) =>
      sendAgentMessage(request, (event) => {
        apply(request.chatId, event);
      }),
    onMutate: ({ workspaceId, request }) => {
      start(workspaceId, request.chatId, request.message);
    },
    onSuccess: (result, { request }) => {
      finish(request.chatId, result);
    },
    onError: (error, { request }) => {
      finish(request.chatId, { error: error.message });
    },
  });
}

/** Answers the permission request the agent is waiting on in a chat (`null` = refuse). */
export function useAnswerPermission(chatId: string) {
  const { answer } = useChatActions();
  return useMutation({
    mutationFn: ({ requestId, optionId }: { requestId: string; optionId: string | null }) =>
      answerAgentPermission(chatId, requestId, optionId),
    onMutate: ({ requestId, optionId }) => {
      answer(chatId, requestId, optionId);
    },
  });
}

/** Asks the agent to stop what it is doing in a chat. */
export function useCancelTurn(chatId: string) {
  return useMutation({ mutationFn: () => cancelAgentTurn(chatId) });
}

/** Deletes a chat: its agent stops and its history is removed from the list (and from disk on the next save). */
export function useDeleteChat(workspaceId: string) {
  const { remove } = useChatActions();
  return useMutation({
    mutationFn: (chatId: string) => resetAgentConversation(chatId),
    onSuccess: (_, chatId) => {
      remove(workspaceId, chatId);
    },
  });
}
