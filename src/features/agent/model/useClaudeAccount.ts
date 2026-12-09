import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cancelClaudeSignIn, claudeSignIn, claudeSignOut } from "@/features/agent/api/agents";
import { claudeAccountQueryOptions } from "@/features/agent/api/queries";
import { queryKeys } from "@/lib/tauri";
import type { ClaudeAccount } from "@/shared/types";

/** The user's Claude account (`claude_account`), through the query cache. */
export function useClaudeAccount() {
  return useQuery(claudeAccountQueryOptions());
}

/** The account Rust returned is the truth: put it in the cache instead of guessing. */
function useStoreAccount() {
  const queryClient = useQueryClient();
  return (account: ClaudeAccount) => {
    queryClient.setQueryData(queryKeys.claudeAccount(), account);
  };
}

/** Signs in with the user's own account (opens the browser); pending until they finish or cancel. */
export function useClaudeSignIn() {
  const store = useStoreAccount();
  return useMutation({ mutationFn: claudeSignIn, onSuccess: store });
}

export function useCancelClaudeSignIn() {
  return useMutation({ mutationFn: cancelClaudeSignIn });
}

export function useClaudeSignOut() {
  const store = useStoreAccount();
  return useMutation({ mutationFn: claudeSignOut, onSuccess: store });
}
