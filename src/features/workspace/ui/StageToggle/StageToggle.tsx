import { Circle, CircleCheck } from "lucide-react";
import { Button } from "@/shared/ui";

export type StageToggleProps = {
  /** The file's name, for the accessible label. */
  name: string;
  isStaged: boolean;
  onToggle: () => void;
};

/** A row's "include in the next commit" switch. The state is the icon, so color is never the only signal. */
export function StageToggle({ name, isStaged, onToggle }: StageToggleProps) {
  return (
    <Button
      variant="ghost"
      size="icon-xs"
      aria-label={`${isStaged ? "Unstage" : "Stage"} ${name}`}
      aria-pressed={isStaged}
      onPress={onToggle}
    >
      {isStaged ? (
        <CircleCheck aria-hidden className="!text-primary" />
      ) : (
        <Circle aria-hidden />
      )}
    </Button>
  );
}
