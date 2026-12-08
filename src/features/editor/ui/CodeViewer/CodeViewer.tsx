import { useEffect, useRef } from "react";
import { EditorView } from "@codemirror/view";
import { languageIdForPath, loadLanguage } from "@/features/editor/lib/languages";
import { createReadOnlyState, languageCompartment } from "@/features/editor/lib/readOnlyState";

export type CodeViewerProps = {
  /** Project-relative path; picks the syntax highlighting. */
  path: string;
  text: string;
  /** Accessible name of the code area, e.g. "Contents of src/main.tsx". */
  label: string;
};

/** A read-only CodeMirror view of one file. The view is created once and its document swapped per file. */
export function CodeViewer({ path, text, label }: CodeViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) return;
    const view = new EditorView({ parent, state: createReadOnlyState("") });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.setState(createReadOnlyState(text));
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
  }, [path, text, label]);

  return <div ref={containerRef} className="h-full min-h-0 overflow-hidden bg-editor" />;
}
