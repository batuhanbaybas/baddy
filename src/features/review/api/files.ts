import { call } from "@/lib/tauri";
import type { FileContent } from "@/shared/types";

/** Reads a file of a project opened in baddy (read-only; binary and very large files come back as a notice). */
export function readProjectFile(projectPath: string, relativePath: string): Promise<FileContent> {
  return call<FileContent>("read_project_file", { projectPath, relativePath });
}
