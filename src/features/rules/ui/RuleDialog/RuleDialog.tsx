import { RuleForm } from "@/features/rules/ui/RuleForm";
import type { Rule } from "@/shared/types";
import { Dialog, DialogForm } from "@/shared/ui";

export type PendingRuleAction = { type: "create" } | { type: "edit"; rule: Rule } | { type: "delete"; rule: Rule };

export type RuleDialogProps = {
  /** The dialog is open while this is set. */
  pending: PendingRuleAction | null;
  /** The scope a new rule gets (`null`: all projects). */
  projectPath: string | null;
  onClose: () => void;
  onSave: (rule: Rule) => void;
  onDelete: (id: string) => void;
};

/** The Rules page's dialog: writing a new rule, editing one, or confirming a delete. */
export function RuleDialog({ pending, projectPath, onClose, onSave, onDelete }: RuleDialogProps) {
  return (
    <Dialog
      isOpen={pending !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      {(pending?.type === "create" || pending?.type === "edit") && (
        <RuleForm
          isNew={pending.type === "create"}
          initialTitle={pending.type === "edit" ? pending.rule.title : ""}
          initialBody={pending.type === "edit" ? pending.rule.body : ""}
          onSubmit={(title, body) => {
            const base =
              pending.type === "edit" ? pending.rule : { id: crypto.randomUUID(), enabled: true, projectPath };
            onSave({ ...base, title, body });
          }}
        />
      )}
      {pending?.type === "delete" && (
        <DialogForm
          title="Delete this rule?"
          description={`"${pending.rule.title}" is removed. No file in your projects is touched.`}
          submitLabel="Delete rule"
          submitVariant="destructive"
          onSubmit={() => {
            onDelete(pending.rule.id);
          }}
        />
      )}
    </Dialog>
  );
}
