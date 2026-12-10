import type { Transport } from "@codemirror/lsp-client";
import { sendLanguageServerMessage } from "@/features/lsp/api/servers";

/**
 * The connection between the language-server client and one server session. Messages that arrive before the
 * client subscribed are kept and replayed, so nothing the server says first is lost.
 */
export class ServerTransport implements Transport {
  private readonly handlers = new Set<(value: string) => void>();
  private backlog: string[] = [];
  private sessionId: number | null = null;

  /** Called once Rust has started the server. */
  attach(sessionId: number) {
    this.sessionId = sessionId;
  }

  /** A message from the server. */
  receive(json: string) {
    if (this.handlers.size === 0) {
      this.backlog.push(json);
      return;
    }
    for (const handler of this.handlers) handler(json);
  }

  send(message: string) {
    if (this.sessionId === null) throw new Error("The language server has not started yet.");
    sendLanguageServerMessage(this.sessionId, message).catch(() => {
      // The server went away; its exit is reported separately and ends the client.
    });
  }

  subscribe(handler: (value: string) => void) {
    this.handlers.add(handler);
    const pending = this.backlog;
    this.backlog = [];
    for (const json of pending) handler(json);
  }

  unsubscribe(handler: (value: string) => void) {
    this.handlers.delete(handler);
  }
}
