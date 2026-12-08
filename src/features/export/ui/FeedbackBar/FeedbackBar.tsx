import { useState } from "react";
import { Check, ClipboardCopy, MessageSquareText, TextQuote } from "lucide-react";
import { toAppError } from "@/lib/tauri";
import { copyText } from "@/features/export/api/clipboard";
import { useFeedbackPrompt } from "@/features/export/model/useFeedbackPrompt";
import { Button } from "@/shared/ui";

export type FeedbackBarProps = {
  workspaceId: string | null;
  /** Puts the prompt into the message to the agent (without sending it). */
  onAddToMessage: (prompt: string) => void;
  /** The "Add to message" shortcut in `aria-keyshortcuts` form, e.g. "Meta+Shift+E Control+Shift+E". */
  addKeyShortcuts: string;
};

/** "copied" remembers which prompt was copied, so new comments make the button say "Copy" again. */
type CopyState = { status: "idle" } | { status: "copied"; prompt: string } | { status: "error"; message: string };

/**
 * Above the agent input while there are review comments: hands them to the agent as one markdown
 * prompt, either into the message box or onto the clipboard (to paste into Claude Code, Cursor...).
 */
export function FeedbackBar({ workspaceId, onAddToMessage, addKeyShortcuts }: FeedbackBarProps) {
  const { count, prompt } = useFeedbackPrompt(workspaceId);
  const [copyState, setCopyState] = useState<CopyState>({ status: "idle" });

  if (count === 0) return null;
  const isCopied = copyState.status === "copied" && copyState.prompt === prompt;

  async function copy() {
    try {
      await copyText(prompt);
      setCopyState({ status: "copied", prompt });
    } catch (error) {
      setCopyState({ status: "error", message: toAppError(error).message });
    }
  }

  return (
    <section
      aria-label="Review feedback for the agent"
      className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border bg-card px-3 py-1.5 text-sm text-card-foreground shadow-xs"
    >
      <span className="flex min-w-0 flex-[1_1_10rem] items-center gap-2">
        <MessageSquareText aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate">
          {count === 1 ? "1 comment for the agent" : `${String(count)} comments for the agent`}
        </span>
      </span>
      {copyState.status === "error" && (
        <span role="alert" className="text-xs text-destructive">
          Could not copy: {copyState.message}
        </span>
      )}
      <span className="flex items-center gap-1.5">
        <Button variant="ghost" size="sm" onPress={() => void copy()}>
          {isCopied ? <Check aria-hidden /> : <ClipboardCopy aria-hidden />}
          {isCopied ? "Copied" : "Copy"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-keyshortcuts={addKeyShortcuts}
          onPress={() => {
            onAddToMessage(prompt);
          }}
        >
          <TextQuote aria-hidden />
          Add to message
        </Button>
      </span>
    </section>
  );
}
