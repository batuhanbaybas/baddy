import type { Conversation } from "@/features/agent/lib/conversation";
import { markdownToPlainLine } from "@/shared/lib";

/**
 * A number that goes up whenever the conversation needs the user's eyes: they sent a message or the agent
 * asked for a permission. The drawer opens itself when it grows; it drops back when the conversation is cleared.
 */
export function attentionMarker(conversation: Conversation): number {
  return conversation.entries.filter((entry) => entry.kind === "user" || entry.kind === "permission").length;
}

/** The agent's latest sentence on one line, for the closed drawer; `null` before the agent said anything. */
export function lastAgentLine(conversation: Conversation): string | null {
  for (let index = conversation.entries.length - 1; index >= 0; index -= 1) {
    const entry = conversation.entries[index];
    if (entry?.kind !== "agent") continue;
    const line = markdownToPlainLine(entry.text);
    if (line !== "") return line;
  }
  return null;
}

/** `expanded`: the open drawer fills the whole center pane instead of a part of it. */
export type DrawerState = { open: boolean; expanded: boolean; seen: number };

export const closedDrawer: DrawerState = { open: false, expanded: false, seen: 0 };

/** The drawer after the user toggled it; a closed drawer is never expanded. */
export function toggleDrawer(state: DrawerState): DrawerState {
  return { ...state, open: !state.open, expanded: false };
}

/** The drawer after the user pressed "full screen" (or "back"); it opens first when it was closed. */
export function toggleExpanded(state: DrawerState): DrawerState {
  return { ...state, open: true, expanded: state.open ? !state.expanded : true };
}

/** The drawer after the conversation changed: it opens when something new needs attention, else it stays as is. */
export function syncDrawer(state: DrawerState, marker: number): DrawerState {
  if (marker === state.seen) return state;
  return { ...state, open: marker > state.seen ? true : state.open, seen: marker };
}
