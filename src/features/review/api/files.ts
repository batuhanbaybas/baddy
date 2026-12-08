import { call } from "@/lib/tauri";
import type { BaseFile, FileContent } from "@/shared/types";

/** Reads a file of a project opened in baddy (read-only; binary and very large files come back as a notice). */
export function readProjectFile(projectPath: string, relativePath: string): Promise<FileContent> {
  return call<FileContent>("read_project_file", { projectPath, relativePath });
}

/**
 * Saves an edited text file (explicit user action only) and returns its new version. Rejects with a
 * `conflict` AppError if the file changed on disk since `expectedVersion`; pass `null` only when the
 * user chose to overwrite those changes.
 */
export function writeProjectFile(
  projectPath: string,
  relativePath: string,
  text: string,
  expectedVersion: string | null,
): Promise<string> {
  return call<string>("write_project_file", { projectPath, relativePath, text, expectedVersion });
}

/** The last-commit version of a file (pass a renamed file's old path): the "before" side of its diff. */
export function readBaseFile(projectPath: string, relativePath: string): Promise<BaseFile> {
  return call<BaseFile>("read_base_file", { projectPath, relativePath });
}
