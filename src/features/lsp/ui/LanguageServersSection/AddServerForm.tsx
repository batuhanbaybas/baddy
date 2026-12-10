import { useState } from "react";
import { buildCustomServer, customServerProblem, type CustomServerForm } from "@/features/lsp/lib/customServer";
import type { LanguageServer } from "@/shared/types";
import { DialogForm, TextInputField } from "@/shared/ui";

export type AddServerFormProps = {
  takenIds: readonly string[];
  /** Saves the new server; resolves `true` when it worked, which closes the dialog. */
  onAdd: (server: LanguageServer) => Promise<boolean>;
  onDone: () => void;
};

const empty: CustomServerForm = { name: "", command: "", args: "", languageId: "", extensions: "" };

/** The form for a language server the user brings themselves. */
export function AddServerForm({ takenIds, onAdd, onDone }: AddServerFormProps) {
  const [form, setForm] = useState(empty);
  const [showProblem, setShowProblem] = useState(false);
  const problem = customServerProblem(form);
  const field = (key: keyof CustomServerForm) => (value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  return (
    <DialogForm
      title="Add a language server"
      description="Any server that speaks the Language Server Protocol over standard input and output."
      submitLabel="Add server"
      onSubmit={() => {
        if (problem !== null) {
          setShowProblem(true);
          return;
        }
        void onAdd(buildCustomServer(form, takenIds)).then((added) => {
          if (added) onDone();
        });
      }}
    >
      <TextInputField label="Name" placeholder="Ruby" value={form.name} onChange={field("name")} autoFocus />
      <TextInputField label="Command" placeholder="solargraph" value={form.command} onChange={field("command")} />
      <TextInputField label="Arguments" placeholder="stdio" value={form.args} onChange={field("args")} />
      <TextInputField label="Language id" placeholder="ruby" value={form.languageId} onChange={field("languageId")} />
      <TextInputField
        label="File extensions"
        placeholder="rb, rake"
        value={form.extensions}
        onChange={field("extensions")}
        errorMessage={showProblem ? problem : null}
      />
    </DialogForm>
  );
}
