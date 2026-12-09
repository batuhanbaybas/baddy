import { useState } from "react";
import { Button, Composer } from "@/shared/ui";

export type CommentDraftProps = {
  /** e.g. "Lines 3–5", shown in the field's label. */
  linesLabel: string;
  onSubmit: (body: string) => void;
  onCancel: () => void;
};

/** The inline box for a new comment: type what the agent should change, then Enter (Shift + Enter for a new line). */
export function CommentDraft({ linesLabel, onSubmit, onCancel }: CommentDraftProps) {
  const [body, setBody] = useState("");

  return (
    <div className="max-w-2xl font-sans">
      <Composer
        value={body}
        onChange={setBody}
        onSubmit={() => {
          onSubmit(body.trim());
        }}
        canSubmit={body.trim().length > 0}
        label={`Comment on ${linesLabel}`}
        submitLabel="Add comment"
        placeholder={`What should the agent change? (${linesLabel})`}
        autoFocus
        onCancel={onCancel}
        toolbar={
          <Button variant="ghost" size="sm" onPress={onCancel}>
            Cancel
          </Button>
        }
      />
    </div>
  );
}
