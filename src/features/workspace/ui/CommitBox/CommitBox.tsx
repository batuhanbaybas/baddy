import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button, Textarea } from "@/shared/ui";
import { commitBlockReason, commitLabel } from "@/features/workspace/lib/git";

export type CommitBoxProps = {
  /** How many of the listed changes are staged. */
  stagedCount: number;
  isCommitting: boolean;
  /** The agent is writing a message. */
  isWriting: boolean;
  /** Resolves `true` when the commit was made, which clears the message. */
  onCommit: (message: string) => Promise<boolean>;
  /** Asks the agent for a message for the staged files; resolves it, or `null` when it could not. */
  onSuggest: () => Promise<string | null>;
};

/**
 * The message field and the Commit button under the changed files. It commits what is staged, nothing else.
 * "Write with agent" fills the field with a message the user can still edit before committing.
 */
export function CommitBox({ stagedCount, isCommitting, isWriting, onCommit, onSuggest }: CommitBoxProps) {
  const [message, setMessage] = useState("");
  const blocked = commitBlockReason(message, stagedCount);
  const isBusy = isCommitting || isWriting;

  async function commit() {
    if (blocked !== null || isBusy) return;
    if (await onCommit(message)) setMessage("");
  }

  async function suggest() {
    const suggested = await onSuggest();
    if (suggested !== null) setMessage(suggested);
  }

  return (
    <div className="sticky bottom-0 mt-auto flex flex-col gap-2 border-t bg-sidebar p-2">
      <Textarea
        aria-label="Commit message"
        placeholder={isWriting ? "The agent is writing a message…" : "Commit message"}
        value={message}
        disabled={isWriting}
        onChange={(event) => {
          setMessage(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            void commit();
          }
        }}
        className="max-h-32 min-h-14 resize-none text-sm"
      />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          isDisabled={stagedCount === 0 || isBusy}
          onPress={() => {
            void suggest();
          }}
        >
          <Sparkles aria-hidden />
          {isWriting ? "Writing…" : "Write with agent"}
        </Button>
        <Button
          size="sm"
          className="flex-1"
          isDisabled={blocked !== null || isBusy}
          onPress={() => {
            void commit();
          }}
        >
          {isCommitting ? "Committing…" : commitLabel(stagedCount)}
        </Button>
      </div>
      {blocked !== null && stagedCount === 0 && <p className="text-xs text-muted-foreground">{blocked}</p>}
    </div>
  );
}
