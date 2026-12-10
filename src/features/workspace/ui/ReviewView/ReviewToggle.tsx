import { CircleCheck, Circle } from "lucide-react";
import { Button } from "@/shared/ui";

export type ReviewToggleProps = {
  /** The file's name, for the accessible label. */
  name: string;
  isReviewed: boolean;
  onToggle: () => void;
};

/** A row's "I have reviewed this" switch. The state is the icon, so color is never the only signal. */
export function ReviewToggle({ name, isReviewed, onToggle }: ReviewToggleProps) {
  return (
    <Button
      variant="ghost"
      size="icon-xs"
      aria-label={`${isReviewed ? "Mark as not reviewed:" : "Mark as reviewed:"} ${name}`}
      aria-pressed={isReviewed}
      onPress={onToggle}
    >
      {isReviewed ? <CircleCheck aria-hidden className="!text-primary" /> : <Circle aria-hidden />}
    </Button>
  );
}
