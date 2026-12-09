import { useMutation } from "@tanstack/react-query";
import {
  answerAgentPermission,
  cancelAgentTurn,
  resetAgentConversation,
  sendAgentMessage,
} from "@/features/agent/api/agents";
import { useConversationActions } from "@/features/agent/model/conversations";
import type { AgentMessage } from "@/shared/types";

/**
 * Sends a message to the agent. The turn runs until the agent is done (resolves) or fails (rejects with the
 * `AppError` Rust gave); what the agent does meanwhile is applied to the workspace's conversation.
 */
export function useSendAgentMessage() {
  const { start, apply, finish } = useConversationActions();
  return useMutation({
    mutationFn: (request: AgentMessage) =>
      sendAgentMessage(request, (event) => {
        apply(request.workspaceId, event);
      }),
    onMutate: (request) => {
      start(request.workspaceId, request.message);
    },
    onSuccess: (result, request) => {
      finish(request.workspaceId, result);
    },
    onError: (error, request) => {
      finish(request.workspaceId, { error: error.message });
    },
  });
}

/** Answers the permission request the agent is waiting on (`null` = refuse). */
export function useAnswerPermission(workspaceId: string) {
  const { answer } = useConversationActions();
  return useMutation({
    mutationFn: ({ requestId, optionId }: { requestId: string; optionId: string | null }) =>
      answerAgentPermission(workspaceId, requestId, optionId),
    onMutate: ({ requestId, optionId }) => {
      answer(workspaceId, requestId, optionId);
    },
  });
}

/** Asks the agent to stop what it is doing. */
export function useCancelTurn(workspaceId: string) {
  return useMutation({ mutationFn: () => cancelAgentTurn(workspaceId) });
}

/** Ends the conversation: the history is cleared and the agent starts from scratch. */
export function useNewConversation(workspaceId: string) {
  const { clear } = useConversationActions();
  return useMutation({
    mutationFn: () => resetAgentConversation(workspaceId),
    onSuccess: () => {
      clear(workspaceId);
    },
  });
}
