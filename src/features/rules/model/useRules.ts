import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/tauri";
import { rulesQueryOptions } from "@/features/rules/api/queries";
import { saveRules } from "@/features/rules/api/rules";
import type { Rule } from "@/shared/types";

/** The saved rules and the one way to change them: saving the whole list. */
export function useRules() {
  const queryClient = useQueryClient();
  const query = useQuery(rulesQueryOptions());
  const save = useMutation({
    mutationFn: (rules: Rule[]) => saveRules({ version: 1, rules }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.rules() }),
  });
  return { rules: query.data, loadError: query.error, save };
}
