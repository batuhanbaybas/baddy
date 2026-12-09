import { useMutation } from "@tanstack/react-query";
import { openExternalLink } from "@/features/agent/api/agents";

/** Opens a link from the agent's text in the browser, never inside the app window. */
export function useOpenLink() {
  return useMutation({ mutationFn: openExternalLink }).mutate;
}
