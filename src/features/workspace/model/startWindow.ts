import { takeLaunchWelcome } from "@/features/workspace/model/launch";
import { restoreAppState } from "@/features/workspace/model/persistence";
import { showProject } from "@/features/workspace/model/projectWindow";

/** Restores the saved state once. A window opened for a project goes straight into it, skipping the welcome screen. */
export async function startWindow(): Promise<void> {
  const own = await restoreAppState();
  if (!own) return;
  takeLaunchWelcome();
  showProject(own.projectId, own.newWorkspace);
}
