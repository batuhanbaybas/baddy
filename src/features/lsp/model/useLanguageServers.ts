import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/tauri";
import { languageServersQueryOptions } from "@/features/lsp/api/queries";
import { saveLanguageServerSettings } from "@/features/lsp/api/servers";
import type { ServerSettings } from "@/features/lsp/lib/settings";
import { stopServersExcept } from "@/features/lsp/model/clients";
import { toast, useErrorToast } from "@/shared/ui";

/** The known language servers for Settings, and saving the user's choices. A failure is a toast. */
export function useLanguageServers() {
  const queryClient = useQueryClient();
  const query = useQuery(languageServersQueryOptions());
  useErrorToast(query.error, "Could not read the language servers");
  const save = useMutation({
    mutationFn: ({ enabled, custom }: ServerSettings) => saveLanguageServerSettings(enabled, custom),
    onSuccess: (entries) => {
      queryClient.setQueryData(queryKeys.languageServers(), entries);
      stopServersExcept(new Set(entries.filter((entry) => entry.enabled).map((entry) => entry.server.id)));
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
  return {
    entries: query.data ?? null,
    isLoading: query.isPending,
    save: (settings: ServerSettings) => {
      save.mutate(settings);
    },
    /** Resolves `true` when saved, so a dialog can close only then. */
    saveAndWait: (settings: ServerSettings) =>
      save.mutateAsync(settings).then(
        () => true,
        () => false,
      ),
    isSaving: save.isPending,
  };
}
