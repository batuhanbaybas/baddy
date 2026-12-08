import { create } from "zustand";

type DraftState = {
  /** The unsent message in the agent input. */
  draft: string;
  setDraft: (draft: string) => void;
  appendToDraft: (text: string) => void;
};

/**
 * Adds `text` after what is already written, separated by a blank line; text the draft already
 * contains is not added twice.
 */
export function appendText(draft: string, text: string): string {
  const addition = text.trim();
  if (addition === "" || draft.includes(addition)) return draft;
  const current = draft.trimEnd();
  return current === "" ? addition : `${current}\n\n${addition}`;
}

/** The agent input's draft lives here so other features (e.g. review feedback) can add to it. */
const useDraftStore = create<DraftState>()((set) => ({
  draft: "",
  setDraft: (draft) => {
    set({ draft });
  },
  appendToDraft: (text) => {
    set((state) => ({ draft: appendText(state.draft, text) }));
  },
}));

export function useAgentDraft() {
  const draft = useDraftStore((state) => state.draft);
  const setDraft = useDraftStore((state) => state.setDraft);
  return { draft, setDraft };
}

/** Adds text (e.g. review feedback) to the message being written to the agent; it is not sent. */
export function useAppendToAgentDraft(): (text: string) => void {
  return useDraftStore((state) => state.appendToDraft);
}
