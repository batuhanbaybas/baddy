import { queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/lib/tauri";
import { loadRules } from "@/features/rules/api/rules";

export function rulesQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.rules(),
    queryFn: async () => (await loadRules())?.rules ?? [],
  });
}
