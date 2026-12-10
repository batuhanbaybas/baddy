import { useRef, useState, type ReactNode } from "react";
import type { Extension } from "@codemirror/state";
import { useBlocker } from "@tanstack/react-router";
import { CircleAlert, CloudAlert, Columns2, LoaderCircle, Save } from "lucide-react";
import { toAppError } from "@/lib/tauri";
import { CodeEditor, SplitDiffView, type CodeEditorHandle, type EditorAnnotation } from "@/features/editor";
import { createAnchor, lineRangeLabel, splitLines, type LineRange } from "@/features/review/lib/anchor";
import { placeComments } from "@/features/review/lib/placeComments";
import { useCommentActions, useWorkspaceComments } from "@/features/review/model/comments";
import { useSaveFile } from "@/features/review/model/useSaveFile";
import { CommentCard } from "@/features/review/ui/CommentCard";
import { CommentDraft } from "@/features/review/ui/CommentDraft";
import type { Anchor } from "@/shared/types";
import { Button, Dialog, DialogForm, InlineNotice, Panel } from "@/shared/ui";

export type FileEditorProps = {
  workspaceId: string;
  projectPath: string;
  path: string;
  /** The text and version as read from disk. */
  text: string;
  version: string;
  /** Throws away unsaved edits and reads the file from disk again. */
  onReload: () => void;
  saveKey: string;
  commentKey: string;
  /** The last committed text to show the changes against (`null`: no diff), and why it is missing. */
  original: string | null;
  diffNotice: string | null;
  nextChangeKey: string;
  previousChangeKey: string;
  /** Extra controls next to Save in the header. */
  headerActions?: ReactNode;
  /** What a language server adds to the editor; `null` until one is connected. */
  languageServer?: Extension | null;
};

type SaveState =
  { status: "idle" } | { status: "saving" } | { status: "conflict" } | { status: "error"; message: string };

/**
 * One text file: edit it and save it explicitly (⌘S / Save), and leave comments for the agent on any
 * line (click a line number, or select lines and press ⌘/Ctrl + Enter). Never writes on its own.
 */
export function FileEditor({
  workspaceId,
  projectPath,
  path,
  text,
  version: initialVersion,
  onReload,
  saveKey,
  commentKey,
  original,
  diffNotice,
  nextChangeKey,
  previousChangeKey,
  headerActions,
  languageServer = null,
}: FileEditorProps) {
  const editorRef = useRef<CodeEditorHandle>(null);
  const versionRef = useRef(initialVersion);
  const [isDirty, setIsDirty] = useState(false);
  // Side-by-side changes (read-only). The normal editor stays mounted underneath, so unsaved edits are never lost.
  const [split, setSplit] = useState<{ text: string } | null>(null);
  const [saveState, setSaveState] = useState<SaveState>({ status: "idle" });
  // A new id per draft, so opening it on other lines places a new box instead of keeping the old spot.
  const [draft, setDraft] = useState<{ id: string; lines: LineRange } | null>(null);
  // Positions decided while this file is open (comments added or moved by saved edits).
  const [knownLines, setKnownLines] = useState<ReadonlyMap<string, LineRange>>(() => new Map());

  const saveFile = useSaveFile(projectPath);
  const comments = useWorkspaceComments(workspaceId);
  const { addComment, removeComment, updateAnchors } = useCommentActions();
  const { placed, outdated } = placeComments(comments, path, splitLines(text), knownLines);

  const annotations: EditorAnnotation[] = placed.map(({ comment, lines }) => ({
    id: comment.id,
    fromLine: lines.startLine,
    toLine: lines.endLine,
  }));
  if (draft) annotations.push({ id: draft.id, fromLine: draft.lines.startLine, toLine: draft.lines.endLine });

  const blocker = useBlocker({
    shouldBlockFn: () => isDirty,
    enableBeforeUnload: () => isDirty,
    withResolver: true,
  });

  function currentLines(id: string, fallback: LineRange): LineRange {
    const lines = editorRef.current?.getAnnotationLines().get(id);
    return lines ? { startLine: lines.fromLine, endLine: lines.toLine } : fallback;
  }

  function submitComment(body: string) {
    const editor = editorRef.current;
    if (!draft || !editor) return;
    const lines = currentLines(draft.id, draft.lines);
    const id = crypto.randomUUID();
    setKnownLines((current) => new Map(current).set(id, lines));
    addComment(workspaceId, {
      id,
      filePath: path,
      side: "new",
      anchor: createAnchor(editor.getLines(), lines.startLine, lines.endLine),
      body,
      kind: "issue",
      status: "open",
      createdAt: new Date().toISOString(),
    });
    setDraft(null);
    editor.focus();
  }

  async function save(overwrite: boolean) {
    const editor = editorRef.current;
    if (!editor || saveState.status === "saving") return;
    setSaveState({ status: "saving" });
    try {
      versionRef.current = await saveFile.mutateAsync({
        relativePath: path,
        text: editor.getText(),
        expectedVersion: overwrite ? null : versionRef.current,
      });
    } catch (error) {
      const appError = toAppError(error);
      setSaveState(
        appError.kind === "conflict" ? { status: "conflict" } : { status: "error", message: appError.message },
      );
      return;
    }
    editor.markSaved();
    setSaveState({ status: "idle" });

    // The saved text is what comments refer to from now on: re-anchor them where they are now.
    const lines = editor.getLines();
    const anchors = new Map<string, Anchor>();
    const nextKnown = new Map(knownLines);
    for (const { comment, lines: fallback } of placed) {
      const range = currentLines(comment.id, fallback);
      anchors.set(comment.id, createAnchor(lines, range.startLine, range.endLine));
      nextKnown.set(comment.id, range);
    }
    setKnownLines(nextKnown);
    updateAnchors(workspaceId, anchors);
  }

  function renderAnnotation(id: string) {
    if (id === draft?.id) {
      return (
        <CommentDraft
          linesLabel={lineRangeLabel(currentLines(draft.id, draft.lines))}
          onSubmit={submitComment}
          onCancel={() => {
            setDraft(null);
            editorRef.current?.focus();
          }}
        />
      );
    }
    const entry = placed.find(({ comment }) => comment.id === id);
    if (!entry) return null;
    return (
      <CommentCard
        comment={entry.comment}
        lines={currentLines(id, entry.lines)}
        onDelete={() => {
          removeComment(workspaceId, id);
        }}
      />
    );
  }

  return (
    <Panel
      title={isDirty ? `${path} •` : path}
      titleStyle="path"
      actions={
        <>
          {original !== null && (
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={split !== null}
              onPress={() => {
                setSplit(split === null ? { text: editorRef.current?.getText() ?? text } : null);
              }}
            >
              <Columns2 aria-hidden />
              Split view
            </Button>
          )}
          {headerActions}
          {isDirty && <span className="text-xs text-muted-foreground">Unsaved changes</span>}
          <Button
            variant={isDirty ? "default" : "ghost"}
            size="sm"
            isDisabled={!isDirty || saveState.status === "saving"}
            aria-keyshortcuts="Meta+S Control+S"
            onPress={() => void save(false)}
          >
            {saveState.status === "saving" ? (
              <LoaderCircle aria-hidden className="animate-spin" />
            ) : (
              <Save aria-hidden />
            )}
            Save
          </Button>
        </>
      }
    >
      <div className="flex h-full min-h-0 flex-col">
        {saveState.status === "conflict" && (
          <InlineNotice
            tone="warning"
            icon={<CloudAlert aria-hidden />}
            actions={
              <>
                <Button variant="outline" size="sm" onPress={onReload}>
                  Discard mine and reload
                </Button>
                <Button variant="destructive" size="sm" onPress={() => void save(true)}>
                  Overwrite
                </Button>
              </>
            }
          >
            This file changed on disk since you opened it (the agent may have edited it). Nothing was saved.
          </InlineNotice>
        )}
        {saveState.status === "error" && (
          <InlineNotice tone="destructive" icon={<CircleAlert aria-hidden />}>
            Could not save: {saveState.message}
          </InlineNotice>
        )}
        {diffNotice !== null && (
          <InlineNotice tone="info" icon={<CircleAlert aria-hidden />}>
            {diffNotice}
          </InlineNotice>
        )}
        {outdated.length > 0 && (
          <section aria-label="Comments that no longer match the code" className="border-b">
            <InlineNotice tone="info" icon={<CircleAlert aria-hidden />} className="border-b-0">
              {outdated.length === 1
                ? "1 comment no longer matches the code: its lines changed or were removed."
                : `${String(outdated.length)} comments no longer match the code: their lines changed or were removed.`}
            </InlineNotice>
            <div className="flex max-h-48 flex-col gap-2 overflow-auto px-3 pb-2">
              {outdated.map((comment) => (
                <CommentCard
                  key={comment.id}
                  comment={comment}
                  onDelete={() => {
                    removeComment(workspaceId, comment.id);
                  }}
                />
              ))}
            </div>
          </section>
        )}
        {split !== null && original !== null && (
          <SplitDiffView path={path} original={original} text={split.text} className="min-h-0 flex-1 overflow-auto" />
        )}
        <div className={split === null ? "min-h-0 flex-1" : "hidden"}>
          <CodeEditor
            ref={editorRef}
            path={path}
            text={text}
            label={`Contents of ${path}`}
            onDirtyChange={setIsDirty}
            saveKey={saveKey}
            onSave={() => void save(false)}
            original={original}
            nextChangeKey={nextChangeKey}
            previousChangeKey={previousChangeKey}
            annotations={annotations}
            languageServer={languageServer}
            renderAnnotation={renderAnnotation}
            annotateKey={commentKey}
            onRequestAnnotation={(fromLine, toLine) => {
              setDraft({ id: `draft-${crypto.randomUUID()}`, lines: { startLine: fromLine, endLine: toLine } });
            }}
          />
        </div>
        <p className="shrink-0 border-t px-3 py-1.5 text-xs text-muted-foreground">
          Leave feedback for the agent: click the + beside a line, or drag down the line numbers to cover several lines.{" "}
          {"\u2318"}/Ctrl + Enter comments on the selected lines.
        </p>
      </div>
      <Dialog
        isOpen={blocker.status === "blocked"}
        onOpenChange={(isOpen) => {
          if (!isOpen && blocker.status === "blocked") blocker.reset();
        }}
      >
        <DialogForm
          title="Discard unsaved changes?"
          description={`Your edits to ${path} have not been saved and will be lost.`}
          submitLabel="Discard changes"
          submitVariant="destructive"
          onSubmit={() => {
            if (blocker.status === "blocked") blocker.proceed();
          }}
        />
      </Dialog>
    </Panel>
  );
}
