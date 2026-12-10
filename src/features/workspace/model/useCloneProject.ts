import { useMutation } from "@tanstack/react-query";
import { cloneProject, pickCloneDestination } from "@/features/workspace/api/projects";

/** Choosing where a clone goes, and cloning. Failures are shown by the form (they come back as `error`). */
export function useCloneProject() {
  const pickDestination = useMutation({ mutationFn: pickCloneDestination });
  const clone = useMutation({
    mutationFn: ({ url, destination }: { url: string; destination: string }) => cloneProject(url, destination),
  });
  return { pickDestination, clone };
}
