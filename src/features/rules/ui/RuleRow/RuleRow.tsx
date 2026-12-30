import { Circle, CircleCheck, Pencil, Trash2 } from "lucide-react";
import type { Rule } from "@/shared/types";
import { ActionMenu, Button } from "@/shared/ui";

export type RuleRowProps = {
  rule: Rule;
  /** While a change is being saved. */
  isDisabled: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

/** One rule: its on/off switch, name, text and actions. */
export function RuleRow({ rule, isDisabled, onToggle, onEdit, onDelete }: RuleRowProps) {
  return (
    <li className="flex items-start gap-2">
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={`Use the rule ${rule.title}`}
        aria-pressed={rule.enabled}
        isDisabled={isDisabled}
        onPress={onToggle}
      >
        {rule.enabled ? <CircleCheck aria-hidden className="text-primary" /> : <Circle aria-hidden />}
      </Button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {rule.title}
          {!rule.enabled && <span className="font-normal text-muted-foreground"> (off)</span>}
        </p>
        <p className="line-clamp-2 text-sm whitespace-pre-line text-muted-foreground">{rule.body}</p>
      </div>
      <ActionMenu
        label={`Actions for ${rule.title}`}
        actions={[
          { id: "edit", label: "Edit", icon: <Pencil aria-hidden />, onAction: onEdit },
          { id: "delete", label: "Delete", icon: <Trash2 aria-hidden />, variant: "destructive", onAction: onDelete },
        ]}
      />
    </li>
  );
}
