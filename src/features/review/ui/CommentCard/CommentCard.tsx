import { MessageSquareText, Trash2 } from "lucide-react";
import { lineRangeLabel, type LineRange } from "@/features/review/lib/anchor";
import type { Comment } from "@/shared/types";
import { Button } from "@/shared/ui";

export type CommentCardProps = {
  comment: Comment;
  /** Where the comment is now; omitted for an outdated comment. */
  lines?: LineRange | undefined;
  onDelete: () => void;
};

/** One saved comment for the agent, shown under the lines it is about. */
export function CommentCard({ comment, lines, onDelete }: CommentCardProps) {
  return (
    <article
      aria-label={`Comment on ${lineRangeLabel(lines ?? comment.anchor)}`}
      className="flex max-w-2xl flex-col gap-1 rounded-lg border bg-card px-3 py-2 font-sans text-sm text-card-foreground shadow-xs"
    >
      <header className="flex items-center gap-2 text-xs text-muted-foreground">
        <MessageSquareText aria-hidden className="size-3.5" />
        <span className="font-medium text-foreground">For the agent</span>
        <span>· {lines ? lineRangeLabel(lines) : `was ${lineRangeLabel(comment.anchor)}`}</span>
        <Button variant="ghost" size="icon-xs" aria-label="Delete comment" onPress={onDelete} className="ml-auto">
          <Trash2 aria-hidden />
        </Button>
      </header>
      {!lines && (
        <pre className="truncate rounded bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">
          {comment.anchor.lineText}
        </pre>
      )}
      <p className="break-words whitespace-pre-wrap">{comment.body}</p>
    </article>
  );
}
