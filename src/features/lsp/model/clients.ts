import { LSPClient } from "@codemirror/lsp-client";
import { sanitizeHtml } from "@/features/lsp/lib/sanitize";
import { fileUri } from "@/features/lsp/lib/uri";
import { startLanguageServer, stopLanguageServer } from "@/features/lsp/api/servers";
import { reviewExtensions, type LspKeys } from "@/features/lsp/model/editorExtensions";
import { ServerTransport } from "@/features/lsp/model/transport";
import { BaddyWorkspace } from "@/features/lsp/model/workspace";
import type { LanguageServer } from "@/shared/types";
import { toast } from "@/shared/ui";

/** Language servers can take a while on their first request (indexing a project). */
const REQUEST_TIMEOUT_MS = 15000;

type Slot = {
  serverId: string;
  client: Promise<LSPClient | null>;
  /** Opens a project file by its URI for a jump to another file; `false` when it is not a project file. */
  showFile: { current: (uri: string) => boolean };
  /** The server stopped or never started: no new attempt until Settings change. */
  isDead: boolean;
  stop: () => void;
};

const slots = new Map<string, Slot>();

function launch(projectPath: string, server: LanguageServer, keys: LspKeys, showFile: (uri: string) => boolean): Slot {
  const transport = new ServerTransport();
  let sessionId: number | null = null;
  let client: LSPClient | null = null;
  const slot: Slot = {
    serverId: server.id,
    showFile: { current: showFile },
    isDead: false,
    client: Promise.resolve(null),
    stop: () => {
      slot.isDead = true;
      client?.disconnect();
      if (sessionId !== null) stopLanguageServer(sessionId).catch(() => undefined);
    },
  };
  const fail = (message: string) => {
    if (slot.isDead) return;
    slot.stop();
    toast.error(message);
  };
  slot.client = (async () => {
    try {
      sessionId = await startLanguageServer(projectPath, server.id, (event) => {
        if (event.kind === "message") transport.receive(event.json);
        else fail(event.message);
      });
      transport.attach(sessionId);
      client = new LSPClient({
        rootUri: fileUri(projectPath),
        timeout: REQUEST_TIMEOUT_MS,
        sanitizeHTML: sanitizeHtml,
        extensions: reviewExtensions(keys),
        workspace: (created) => new BaddyWorkspace(created, (uri) => slot.showFile.current(uri)),
      }).connect(transport);
      await client.initializing;
      return slot.isDead ? null : client;
    } catch (error) {
      fail(error instanceof Error ? error.message : `${server.name} could not start.`);
      return null;
    }
  })();
  return slot;
}

/**
 * The connected client of a server for a project, starting the server the first time. One server process serves
 * every file of the project. `null` when it could not start or has stopped (the user was told once).
 */
export function acquireClient(args: {
  projectPath: string;
  server: LanguageServer;
  keys: LspKeys;
  showFile: (uri: string) => boolean;
}): Promise<LSPClient | null> {
  const key = `${args.projectPath}\u0000${args.server.id}`;
  let slot = slots.get(key);
  if (!slot) {
    slot = launch(args.projectPath, args.server, args.keys, args.showFile);
    slots.set(key, slot);
  }
  slot.showFile.current = args.showFile;
  return slot.isDead ? Promise.resolve(null) : slot.client;
}

/**
 * Stops the servers that are no longer allowed (turned off or removed in Settings) and forgets them, along with
 * any that crashed, so turning one on again starts it fresh. Servers that stay on keep running.
 */
export function stopServersExcept(allowedIds: ReadonlySet<string>) {
  for (const [key, slot] of slots) {
    if (allowedIds.has(slot.serverId) && !slot.isDead) continue;
    slot.stop();
    slots.delete(key);
  }
}
