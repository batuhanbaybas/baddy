import { call } from "@/lib/tauri";
import type { DirectoryEntry, LocalProject, ProjectChanges } from "@/shared/types";

/**
 * Opens the OS folder picker (in Rust) and returns the inspected project folder, or `null` if the user
 * cancelled. Rejects with an `AppError`. Desktop app only.
 */
export function pickProjectFolder(): Promise<LocalProject | null> {
  return call<LocalProject | null>("pick_project_folder");
}

/** Opens the OS folder picker for where a clone should go; `null` if cancelled. Nothing is registered yet. */
export function pickCloneDestination(): Promise<string | null> {
  return call<string | null>("pick_clone_destination");
}

/**
 * Clones a repository into a new folder inside `destination` and returns it as a project folder. Rust accepts
 * only network addresses and never overwrites an existing folder. Can take a while.
 */
export function cloneProject(url: string, destination: string): Promise<LocalProject> {
  return call<LocalProject>("clone_project", { url, destination });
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

/** A new empty file in `parentDir` ("" for the root); resolves with its project-relative path. */
export function createProjectFile(projectPath: string, parentDir: string, name: string): Promise<string> {
  return call<string>("create_project_file", { projectPath, parentDir, name });
}

/** A new empty folder in `parentDir` ("" for the root); resolves with its project-relative path. */
export function createProjectFolder(projectPath: string, parentDir: string, name: string): Promise<string> {
  return call<string>("create_project_folder", { projectPath, parentDir, name });
}

/** Moves a file or folder into `toDir` ("" for the root); resolves with its new path. Never replaces anything. */
export function moveProjectEntry(projectPath: string, from: string, toDir: string): Promise<string> {
  return call<string>("move_project_entry", { projectPath, from, toDir });
}

/** Renames a file or folder in its own folder; resolves with its new path. Never replaces anything. */
export function renameProjectEntry(projectPath: string, path: string, newName: string): Promise<string> {
  return call<string>("rename_project_entry", { projectPath, path, newName });
}

/** Copies a file or folder next to itself as "<name> copy"; resolves with the copy's path. Never replaces anything. */
export function duplicateProjectEntry(projectPath: string, path: string): Promise<string> {
  return call<string>("duplicate_project_entry", { projectPath, path });
}

/** Moves a file or folder to the system Trash (the user confirmed it); it can be restored from there. */
export async function deleteProjectEntry(projectPath: string, path: string): Promise<void> {
  await call<null>("delete_project_entry", { projectPath, path });
}
