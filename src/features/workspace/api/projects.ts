import { call } from "@/lib/tauri";
import type { DirectoryEntry, LocalProject, ProjectChanges } from "@/shared/types";

/**
 * Opens the OS folder picker (in Rust) and returns the inspected project folder, or `null` if the user
 * cancelled. Rejects with an `AppError`. Desktop app only.
 */
export function pickProjectFolder(): Promise<LocalProject | null> {
  return call<LocalProject | null>("pick_project_folder");
}

/** The direct children of `relativeDir` ("" for the root) in a project opened with `pickProjectFolder`. */
export function listProjectDirectory(projectPath: string, relativeDir: string): Promise<DirectoryEntry[]> {
  return call<DirectoryEntry[]>("list_project_directory", {
    projectPath,
    relativeDir,
  });
}

/** Tells Rust the project was removed, so its folder can no longer be read. Nothing on disk changes. */
export async function forgetProject(projectPath: string): Promise<void> {
  await call<null>("forget_project", { projectPath });
}

/** Files that differ from the project's last commit (the agent's uncommitted work), with line counts. */
export function listProjectChanges(projectPath: string): Promise<ProjectChanges> {
  return call<ProjectChanges>("list_project_changes", { projectPath });
}
