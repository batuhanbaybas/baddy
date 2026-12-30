import { useState } from "react";
import { validateRule } from "@/features/rules/lib/rules";
import { DialogForm, TextAreaField, TextInputField } from "@/shared/ui";

export type RuleFormProps = {
  /** The rule being edited; empty strings for a new one. */
  initialTitle: string;
  initialBody: string;
  isNew: boolean;
  onSubmit: (title: string, body: string) => void;
};

/** Name and text of one rule, inside a `Dialog`. */
export function RuleForm({ initialTitle, initialBody, isNew, onSubmit }: RuleFormProps) {
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState(initialBody);
  const [wasSubmitted, setWasSubmitted] = useState(false);
  const errors = validateRule(title, body);
  return (
    <DialogForm
      title={isNew ? "New rule" : "Edit rule"}
      description="The agent follows it in every chat it starts from now on."
      submitLabel={isNew ? "Add rule" : "Save rule"}
      onSubmit={() => {
        setWasSubmitted(true);
        if (errors.title === null && errors.body === null) onSubmit(title.trim(), body.trim());
      }}
    >
      <TextInputField
        label="Name"
        value={title}
        onChange={setTitle}
        errorMessage={wasSubmitted ? errors.title : null}
        placeholder="Tests for every function"
        autoFocus
      />
      <TextAreaField
        label="Rule"
        value={body}
        onChange={setBody}
        errorMessage={wasSubmitted ? errors.body : null}
        placeholder="Write a unit test for every new function."
      />
    </DialogForm>
  );
}
