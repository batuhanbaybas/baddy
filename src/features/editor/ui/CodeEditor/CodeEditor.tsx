import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { Prec, type Extension, type Text } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { createEditorState, documentText, languageCompartment } from "@/features/editor/lib/editorState";
import {
  annotationLines,
  annotations as annotationsExtension,
  setAnnotations,
  type AnnotationLines,
  type EditorAnnotation,
} from "@/features/editor/lib/extensions/annotations";
import { diffCompartment, diffView } from "@/features/editor/lib/extensions/diffView";
import { lineActions, type LineRequest } from "@/features/editor/lib/extensions/lineActions";
import { minimap } from "@/features/editor/lib/extensions/minimap";
import { languageIdForPath, loadLanguage } from "@/features/editor/lib/languages";

/** Reads the editor's current state; the editor owns the document, React never mirrors it. */
export type CodeEditorHandle = {
  /** The document as it should be saved (the file's own line endings). */
  getText: () => string;
  /** The document's lines, numbered from 1 like the editor shows them (index + 1). */
  getLines: () => string[];
  /** Where each annotation is now, after any edits since it was placed. */
  getAnnotationLines: () => Map<string, AnnotationLines>;
  /** Marks the current document as saved: it is no longer dirty. */
  markSaved: () => void;
  /** Moves keyboard focus back into the code (e.g. after closing a comment box). */
  focus: () => void;
};

export type CodeEditorProps = {
  ref?: Ref<CodeEditorHandle>;
  /** Project-relative path; picks the syntax highlighting. */
  path: string;
  /** The file's text as read from disk. A new value starts a new document (and drops undo history). */
  text: string;
  /** Accessible name of the code area, e.g. "Contents of src/main.tsx". */
  label: string;
  /** Called when the document starts or stops differing from the last saved text. */
  onDirtyChange: (isDirty: boolean) => void;
  /** Key that saves (e.g. `Mod-s`) and what it does; nothing is written without it. */
  saveKey: string;
  onSave: () => void;
  /** Boxes shown under line ranges (comments, a comment draft), rendered by `renderAnnotation`. */
  annotations: readonly EditorAnnotation[];
  renderAnnotation: (id: string) => ReactNode;
  /** Key (e.g. `Mod-Enter`) that asks to annotate the selected lines; clicking a line number does too. */
  annotateKey: string;
  onRequestAnnotation: LineRequest;
  /**
   * The file's previous version (e.g. the last commit). When given, the changes against it are shown in
   * the document and the change keys move between them. `null`: no diff.
   */
  original?: string | null;
  /** Keys (CodeMirror notation) that jump to the next / previous change. */
  nextChangeKey?: string;
  previousChangeKey?: string;
  /** Mark a small change inside its own line instead of showing the old line as a block above it. */
  inlineDiffs?: boolean;
};

/** A CodeMirror editor for one file. The view is created once; its document is swapped per file. */
export function CodeEditor({
  ref,
  path,
  text,
  label,
  onDirtyChange,
  saveKey,
  onSave,
  annotations,
  renderAnnotation,
  annotateKey,
  onRequestAnnotation,
  original = null,
  nextChangeKey = "Alt-F5",
  previousChangeKey = "Shift-Alt-F5",
  inlineDiffs = false,
}: CodeEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const extensionsRef = useRef<Extension | null>(null);
  const savedDocRef = useRef<Text | null>(null);
  const [boxes, setBoxes] = useState<ReadonlyMap<string, HTMLElement>>(() => new Map());

  // The extensions are built once, so they call the latest handlers through this ref.
  const handlersRef = useRef({ onDirtyChange, onSave, onRequestAnnotation });
  const inlineDiffsRef = useRef(inlineDiffs);
  useLayoutEffect(() => {
    handlersRef.current = { onDirtyChange, onSave, onRequestAnnotation };
    inlineDiffsRef.current = inlineDiffs;
  });

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) return;
    const request: { readonly current: LineRequest } = {
      get current() {
        return handlersRef.current.onRequestAnnotation;
      },
    };
    extensionsRef.current = [
      Prec.high(
        keymap.of([
          {
            key: saveKey,
            run: () => {
              handlersRef.current.onSave();
              return true;
            },
          },
        ]),
      ),
      lineActions(annotateKey, request),
      annotationsExtension({
        mount: (id, element) => {
          setBoxes((current) => new Map(current).set(id, element));
        },
        unmount: (id, element) => {
          setBoxes((current) => {
            if (current.get(id) !== element) return current;
            const next = new Map(current);
            next.delete(id);
            return next;
          });
        },
      }),
      minimap(),
      EditorView.updateListener.of((update) => {
        if (!update.docChanged) return;
        const saved = savedDocRef.current;
        handlersRef.current.onDirtyChange(saved === null || !update.state.doc.eq(saved));
      }),
    ];
    const view = new EditorView({ parent, state: createEditorState("", extensionsRef.current) });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [saveKey, annotateKey]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.setState(
      createEditorState(text, [
        extensionsRef.current ?? [],
        diffCompartment.of(
          original === null
            ? []
            : diffView(original, { next: nextChangeKey, previous: previousChangeKey }, inlineDiffsRef.current),
        ),
      ]),
    );
    savedDocRef.current = view.state.doc;
    handlersRef.current.onDirtyChange(false);
    view.contentDOM.setAttribute("aria-label", label);

    const languageId = languageIdForPath(path);
    if (languageId === null) return;
    let isCurrent = true;
    loadLanguage(languageId).then(
      (language) => {
        if (isCurrent) view.dispatch({ effects: languageCompartment.reconfigure(language) });
      },
      () => {
        // A parser that fails to load leaves the file as plain text, which is still readable.
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [path, text, label, original, nextChangeKey, previousChangeKey]);

  // Switching the diff style redraws the changes in place; the document, undo history and cursor stay.
  useEffect(() => {
    if (original === null) return;
    viewRef.current?.dispatch({
      effects: diffCompartment.reconfigure(
        diffView(original, { next: nextChangeKey, previous: previousChangeKey }, inlineDiffs),
      ),
    });
    // Only the style: a new `original` or key already rebuilds the state above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inlineDiffs]);

  useEffect(() => {
    viewRef.current?.dispatch({ effects: setAnnotations.of(annotations) });
  }, [annotations, text]);

  useImperativeHandle(
    ref,
    () => ({
      getText: () => (viewRef.current ? documentText(viewRef.current.state) : text),
      getLines: () => viewRef.current?.state.doc.toJSON() ?? text.split("\n"),
      getAnnotationLines: () => (viewRef.current ? annotationLines(viewRef.current.state) : new Map()),
      markSaved: () => {
        const view = viewRef.current;
        if (!view) return;
        savedDocRef.current = view.state.doc;
        handlersRef.current.onDirtyChange(false);
      },
      focus: () => {
        viewRef.current?.focus();
      },
    }),
    [text],
  );

  return (
    <div ref={containerRef} className="h-full min-h-0 overflow-hidden bg-editor">
      {[...boxes].map(([id, element]) => createPortal(renderAnnotation(id), element, id))}
    </div>
  );
}
