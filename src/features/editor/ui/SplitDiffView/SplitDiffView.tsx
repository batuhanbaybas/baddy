import { useEffect, useRef } from "react";
import { MergeView } from "@codemirror/merge";
import { EditorState, type Extension } from "@codemirror/state";
import { EditorView, lineNumbers } from "@codemirror/view";
import { languageCompartment } from "@/features/editor/lib/editorState";
import { splitDiffTheme } from "@/features/editor/lib/extensions/splitDiffTheme";
import { languageIdForPath, loadLanguage } from "@/features/editor/lib/languages";
import { editorTheme } from "@/features/editor/lib/theme";

export type SplitDiffViewProps = {
  /** Project-relative path; picks the syntax highlighting. */
  path: string;
  /** The last committed text, shown on the left. */
  original: string;
  /** The current text (with any unsaved edits), shown on the right. */
  text: string;
  className?: string;
};

function sideExtensions(): Extension {
  return [
    EditorState.readOnly.of(true),
    EditorView.editable.of(false),
    lineNumbers(),
    EditorView.lineWrapping,
    editorTheme(),
    splitDiffTheme,
    languageCompartment.of([]),
  ];
}

/**
 * The changes side by side: the committed text on the left, the current text on the right, with the changed
 * lines marked and unchanged stretches folded. Read-only: edits and comments happen in the normal editor.
 */
export function SplitDiffView({ path, original, text, className }: SplitDiffViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) return;
    const view = new MergeView({
      parent,
      a: { doc: original, extensions: sideExtensions() },
      b: { doc: text, extensions: sideExtensions() },
      highlightChanges: true,
      gutter: true,
      collapseUnchanged: { margin: 3, minSize: 6 },
    });
    let isCurrent = true;
    const languageId = languageIdForPath(path);
    if (languageId !== null) {
      loadLanguage(languageId).then(
        (language) => {
          if (!isCurrent) return;
          for (const side of [view.a, view.b]) side.dispatch({ effects: languageCompartment.reconfigure(language) });
        },
        () => {
          // A parser that fails to load leaves plain text, which is still readable.
        },
      );
    }
    return () => {
      isCurrent = false;
      view.destroy();
    };
  }, [path, original, text]);

  return <div ref={containerRef} className={className} />;
}
