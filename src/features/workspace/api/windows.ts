import { call } from "@/lib/tauri";

/** Same shape as `WindowProject` in src-tauri/src/windows.rs. */
export type WindowProject = { projectId: string; folderPath: string | null; newWorkspace: boolean };

/** `true`: show the project in this window. `false`: another window has it (focused, or just opened). */
export function openProjectWindow(project: WindowProject): Promise<boolean> {
  return call<boolean>("open_project_window", { ...project });
}

export function windowProject(): Promise<WindowProject | null> {
  return call<WindowProject | null>("window_project");
}

export function releaseProjectWindow(): Promise<void> {
  return call<undefined>("release_project_window");
}
