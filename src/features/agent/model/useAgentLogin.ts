import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { agentSignIn, cancelClaudeSignIn } from "@/features/agent/api/agents";
import { agentLoginQueryOptions } from "@/features/agent/api/queries";
import { queryKeys } from "@/lib/tauri";

/** The login state of an agent that has a status command in its CLI (`agent_login_status`). */
export function useAgentLogin(agentId: string, canCheck: boolean) {
  return useQuery(agentLoginQueryOptions(agentId, canCheck));
}

/** Runs the CLI's browser sign-in; pending until the user finishes or cancels. */
export function useAgentSignIn(agentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => agentSignIn(agentId),
    onSuccess: (state) => {
      queryClient.setQueryData(queryKeys.agentLogin(agentId), state);
    },
  });
}

/** Stops the sign-in that waits for the browser (one at a time, for every agent). */
export function useCancelAgentSignIn() {
  return useMutation({ mutationFn: cancelClaudeSignIn });
}
