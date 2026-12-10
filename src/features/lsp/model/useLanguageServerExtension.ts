import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Extension } from "@codemirror/state";
import { languageServersQueryOptions } from "@/features/lsp/api/queries";
import { serverForPath } from "@/features/lsp/lib/match";
import { projectFileUri, relativePathFromUri } from "@/features/lsp/lib/uri";
import { acquireClient } from "@/features/lsp/model/clients";
import type { LspKeys } from "@/features/lsp/model/editorExtensions";

export type UseLanguageServerOptions = {
  projectPath: string;
  /** The open file, relative to the project root. */
  path: string;
  /** Shows another project file (a jump to a definition elsewhere). */
  onOpenFile: (path: string) => void;
  keys: LspKeys;
};

/**
 * The editor extension that connects this file to its language server, or `null` while there is none: no server
 * is turned on for this kind of file, it is still starting, or it failed (a toast said why). Starting a server is
 * triggered here, only for a file the user opened.
 */
export function useLanguageServerExtension({
  projectPath,
  path,
  onOpenFile,
  keys,
}: UseLanguageServerOptions): Extension | null {
  const { data: servers } = useQuery(languageServersQueryOptions());
  const match = servers ? serverForPath(servers, path) : null;
  const serverId = match?.server.id;
  const languageId = match?.languageId;
  const [ready, setReady] = useState<{ key: string; extension: Extension } | null>(null);
  const key = `${projectPath}\u0000${path}\u0000${serverId ?? ""}`;
  const { definition, references } = keys;

  useEffect(() => {
    if (!match) return;
    let isCurrent = true;
    acquireClient({
      projectPath,
      server: match.server,
      keys: { definition, references },
      showFile: (uri) => {
        const target = relativePathFromUri(projectPath, uri);
        if (target === null) return false;
        onOpenFile(target);
        return true;
      },
    }).then(
      (client) => {
        if (isCurrent && client) {
          setReady({ key, extension: client.plugin(projectFileUri(projectPath, path), languageId) });
        }
      },
      () => undefined,
    );
    return () => {
      isCurrent = false;
    };
    // `match` itself is rebuilt every render; its server and language are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, languageId, definition, references]);

  return ready?.key === key ? ready.extension : null;
}
