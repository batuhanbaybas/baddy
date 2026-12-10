import { Workspace, LSPPlugin, type LSPClient, type WorkspaceFile } from "@codemirror/lsp-client";
import type { Text } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";

/** How long a jump to another file waits for that file's editor to appear. */
const DISPLAY_TIMEOUT_MS = 5000;

class OpenFile implements WorkspaceFile {
  constructor(
    readonly uri: string,
    readonly languageId: string,
    public version: number,
    public doc: Text,
    private readonly view: EditorView,
  ) {}

  getView(): EditorView {
    return this.view;
  }
}

/**
 * The files the language server knows about: the one open in the editor (baddy shows one file at a time, with one
 * editor). Jumping to a definition in another file asks baddy to open it (`showFile`) and waits for its editor.
 */
export class BaddyWorkspace extends Workspace {
  files: OpenFile[] = [];
  private readonly versions: Record<string, number> = Object.create(null) as Record<string, number>;
  private readonly waiting = new Map<string, (view: EditorView | null) => void>();
  private readonly showFile: (uri: string) => boolean;

  constructor(client: LSPClient, showFile: (uri: string) => boolean) {
    super(client);
    this.showFile = showFile;
  }

  private nextVersion(uri: string): number {
    const next = (this.versions[uri] ?? -1) + 1;
    this.versions[uri] = next;
    return next;
  }

  syncFiles() {
    const updates = [];
    for (const file of this.files) {
      const plugin = LSPPlugin.get(file.getView());
      if (!plugin || plugin.unsyncedChanges.empty) continue;
      updates.push({ changes: plugin.unsyncedChanges, file, prevDoc: file.doc });
      file.doc = file.getView().state.doc;
      file.version = this.nextVersion(file.uri);
      plugin.clear();
    }
    return updates;
  }

  openFile(uri: string, languageId: string, view: EditorView) {
    if (this.getFile(uri)) this.closeFile(uri);
    const file = new OpenFile(uri, languageId, this.nextVersion(uri), view.state.doc, view);
    this.files.push(file);
    this.client.didOpen(file);
    this.waiting.get(uri)?.(view);
    this.waiting.delete(uri);
  }

  closeFile(uri: string, view?: EditorView) {
    const file = this.getFile(uri);
    // A newer editor may already hold the file (the old one is torn down after it): leave that one alone.
    if (!file || (view && file.getView() !== view)) return;
    this.files = this.files.filter((candidate) => candidate !== file);
    this.client.didClose(uri);
  }

  override displayFile(uri: string): Promise<EditorView | null> {
    const file = this.getFile(uri);
    if (file) return Promise.resolve(file.getView());
    if (!this.showFile(uri)) return Promise.resolve(null);
    return new Promise((resolve) => {
      this.waiting.set(uri, resolve);
      setTimeout(() => {
        if (this.waiting.get(uri) === resolve) {
          this.waiting.delete(uri);
          resolve(null);
        }
      }, DISPLAY_TIMEOUT_MS);
    });
  }
}
