import { queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/lib/tauri";
import { listLanguageServers } from "@/features/lsp/api/servers";

/** The known servers. Read again when the window regains focus, which is when the user comes back from installing one. */
export function languageServersQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.languageServers(),
    queryFn: listLanguageServers,
  });
}
