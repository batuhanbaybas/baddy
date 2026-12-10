/** `file:` URIs, which is how the language server protocol names files. */

/** The URI of an absolute path (percent-encoded; Windows drive letters and backslashes are handled). */
export function fileUri(absolutePath: string): string {
  const slashed = absolutePath.replaceAll("\\", "/");
  const rooted = slashed.startsWith("/") ? slashed : `/${slashed}`;
  const encoded = rooted
    .split("/")
    .map((segment) => encodeURIComponent(segment).replace(/^([A-Za-z])%3A$/, "$1:"))
    .join("/");
  return `file://${encoded}`;
}

/** The URI of a project file, given the project folder and the file's project-relative path. */
export function projectFileUri(projectPath: string, relativePath: string): string {
  return fileUri(`${projectPath.replace(/[\\/]+$/, "")}/${relativePath}`);
}

/** The project-relative path (with `/`) a `file:` URI names, or `null` when it is outside the project. */
export function relativePathFromUri(projectPath: string, uri: string): string | null {
  if (!uri.startsWith("file://")) return null;
  let path: string;
  try {
    path = decodeURIComponent(new URL(uri).pathname);
  } catch {
    return null;
  }
  const root = projectPath.replaceAll("\\", "/").replace(/\/+$/, "");
  const normalizedRoot = root.startsWith("/") ? root : `/${root}`;
  if (!path.startsWith(`${normalizedRoot}/`)) return null;
  return path.slice(normalizedRoot.length + 1);
}
