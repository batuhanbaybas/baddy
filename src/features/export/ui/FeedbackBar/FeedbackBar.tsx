import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Check, ClipboardCopy, MessageSquareText, TextQuote } from "lucide-react";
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

/**
 * Above the agent input while there are review comments: hands them to the agent as one markdown
 * prompt, either into the message box or onto the clipboard (to paste into Claude Code, Cursor...).
 */
export function FeedbackBar({ workspaceId, onAddToMessage, addKeyShortcuts }: FeedbackBarProps) {
  const { count, prompt } = useFeedbackPrompt(workspaceId);
  // Remembers which prompt was copied, so new comments make the button say "Copy" again.
  const [copiedPrompt, setCopiedPrompt] = useState<string | null>(null);
  const copy = useMutation({
    mutationFn: copyText,
    onSuccess: (_, text) => {
      setCopiedPrompt(text);
    },
  });

  if (count === 0) return null;
  const isCopied = copy.isSuccess && copiedPrompt === prompt;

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
      {copy.isError && (
        <span role="alert" className="text-xs text-destructive">
          Could not copy: {copy.error.message}
        </span>
      )}
      <span className="flex items-center gap-1.5">
        <Button
          variant="ghost"
          size="sm"
          onPress={() => {
            copy.mutate(prompt);
          }}
        >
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
