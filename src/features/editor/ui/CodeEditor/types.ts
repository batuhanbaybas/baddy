import type { ReactNode, Ref } from "react";
import type { Extension } from "@codemirror/state";
import type { AnnotationLines, EditorAnnotation } from "@/features/editor/lib/extensions/annotations";
import type { LineRequest } from "@/features/editor/lib/extensions/lineActions";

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
   * What a connected language server adds to this file. It may arrive after the file opened: it is switched on in
   * place, so the document, the cursor and unsaved edits stay as they are.
   */
  languageServer?: Extension | null;
  /**
   * The file's previous version (e.g. the last commit). When given, the changes against it are shown in
   * the document and the change keys move between them. `null`: no diff.
   */
  original?: string | null;
  /** Keys (CodeMirror notation) that jump to the next / previous change. */
  nextChangeKey?: string;
  previousChangeKey?: string;
};
