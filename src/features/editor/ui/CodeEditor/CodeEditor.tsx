import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Compartment, Prec, type Extension, type Text } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { createEditorState, documentText, languageCompartment } from "@/features/editor/lib/editorState";
import {
  annotationLines,
  annotations as annotationsExtension,
  setAnnotations,
} from "@/features/editor/lib/extensions/annotations";
import { diffCompartment, diffView } from "@/features/editor/lib/extensions/diffView";
import { lineActions, type LineRequest } from "@/features/editor/lib/extensions/lineActions";
import { minimap } from "@/features/editor/lib/extensions/minimap";
import { languageIdForPath, loadLanguage } from "@/features/editor/lib/languages";
import type { CodeEditorProps } from "@/features/editor/ui/CodeEditor/types";

/** Holds what a language server adds (hover, errors, go to definition); empty until a server is connected. */
const languageServerCompartment = new Compartment();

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
  languageServer = null,
}: CodeEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const extensionsRef = useRef<Extension | null>(null);
  const savedDocRef = useRef<Text | null>(null);
  const languageServerRef = useRef<Extension | null>(languageServer);
  const [boxes, setBoxes] = useState<ReadonlyMap<string, HTMLElement>>(() => new Map());

  // The extensions are built once, so they call the latest handlers through this ref.
  const handlersRef = useRef({ onDirtyChange, onSave, onRequestAnnotation });
  useLayoutEffect(() => {
    handlersRef.current = { onDirtyChange, onSave, onRequestAnnotation };
    languageServerRef.current = languageServer;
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
        languageServerCompartment.of(languageServerRef.current ?? []),
        diffCompartment.of(
          original === null ? [] : diffView(original, { next: nextChangeKey, previous: previousChangeKey }),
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

  // Switches the language server's help on (or off) without touching the document.
  useEffect(() => {
    viewRef.current?.dispatch({ effects: languageServerCompartment.reconfigure(languageServer ?? []) });
  }, [languageServer]);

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
