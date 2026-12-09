import { useMutation } from "@tanstack/react-query";
import { sendAgentMessage } from "@/features/agent/api/agents";

/** Sends a message to an agent (`send_agent_message`). Rejects with the `AppError` Rust gave. */
export function useSendAgentMessage() {
  return useMutation({ mutationFn: sendAgentMessage });
}
