import { useState } from "react";
import { LoaderCircle, Plus, TriangleAlert } from "lucide-react";
import { removeRule, rulesOfScope, upsertRule } from "@/features/rules/lib/rules";
import { useRules } from "@/features/rules/model/useRules";
import { RuleDialog, type PendingRuleAction } from "@/features/rules/ui/RuleDialog";
import { RuleRow } from "@/features/rules/ui/RuleRow";
import type { Rule } from "@/shared/types";
import { Button, EmptyState, PageLayout, SelectField, SettingsSection, useErrorToast } from "@/shared/ui";

export type RulesPageProps = {
  /** The projects a rule can be limited to. */
  projects: readonly { name: string; path: string }[];
  onBack: () => void;
};

// The select needs a string id; no folder path is empty.
const ALL_PROJECTS = "";

/** The rules the agent follows: for every project, or for one. Kept by baddy, outside the project folders. */
export function RulesPage({ projects, onBack }: RulesPageProps) {
  const { rules, loadError, save } = useRules();
  const [scope, setScope] = useState(ALL_PROJECTS);
  const [pending, setPending] = useState<PendingRuleAction | null>(null);
  useErrorToast(save.error, "Could not save the rules");
  const projectPath = scope === ALL_PROJECTS ? null : scope;

  function store(next: Rule[]) {
    save.mutate(next);
    setPending(null);
  }

  return (
    <PageLayout
      title="Rules"
      backLabel="Back"
      description="Standing instructions for the agent. baddy keeps them outside your projects, so they never reach git."
      onBack={onBack}
    >
      {loadError !== null && (
        <EmptyState
          icon={<TriangleAlert aria-hidden />}
          title="Rules could not be loaded"
          description={loadError.message}
        />
      )}
      {loadError === null && rules === undefined && (
        <EmptyState icon={<LoaderCircle aria-hidden className="animate-spin" />} title="Loading rules…" />
      )}
      {rules !== undefined && (
        <div className="flex flex-col gap-4">
          <SelectField
            label="Applies to"
            options={[
              { id: ALL_PROJECTS, label: "All projects" },
              ...projects.map((project) => ({ id: project.path, label: project.name })),
            ]}
            value={scope}
            onChange={setScope}
          />
          <SettingsSection
            title={projectPath === null ? "Rules for all projects" : "Rules for this project"}
            description="Changes apply to chats the agent starts afterwards."
            action={
              <Button
                size="sm"
                onPress={() => {
                  setPending({ type: "create" });
                }}
              >
                <Plus aria-hidden />
                New rule
              </Button>
            }
          >
            {rulesOfScope(rules, projectPath).length === 0 ? (
              <p className="text-sm text-muted-foreground">No rules yet.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {rulesOfScope(rules, projectPath).map((rule) => (
                  <RuleRow
                    key={rule.id}
                    rule={rule}
                    isDisabled={save.isPending}
                    onToggle={() => {
                      store(upsertRule(rules, { ...rule, enabled: !rule.enabled }));
                    }}
                    onEdit={() => {
                      setPending({ type: "edit", rule });
                    }}
                    onDelete={() => {
                      setPending({ type: "delete", rule });
                    }}
                  />
                ))}
              </ul>
            )}
          </SettingsSection>
          <RuleDialog
            pending={pending}
            projectPath={projectPath}
            onClose={() => {
              setPending(null);
            }}
            onSave={(rule) => {
              store(upsertRule(rules, rule));
            }}
            onDelete={(id) => {
              store(removeRule(rules, id));
            }}
          />
        </div>
      )}
    </PageLayout>
  );
}
