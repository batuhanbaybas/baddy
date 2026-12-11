import { useNavigate, useRouter } from "@tanstack/react-router";

/**
 * "Back" for the full-window pages (Settings, Agents, Keyboard shortcuts): returns to the screen the user came from,
 * the welcome screen or the workbench, and falls back to the workbench when there is nothing to go back to.
 */
export function useGoBack(): () => void {
  const router = useRouter();
  const navigate = useNavigate();
  return () => {
    if (router.history.canGoBack()) {
      router.history.back();
      return;
    }
    void navigate({ to: "/" });
  };
}
