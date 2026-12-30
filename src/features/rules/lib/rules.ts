import type { Rule } from "@/shared/types";

/** The rules of one scope (`null`: the ones for every project), in the order they were added. */
export function rulesOfScope(rules: readonly Rule[], projectPath: string | null): Rule[] {
  return rules.filter((rule) => rule.projectPath === projectPath);
}

/** Replaces the rule with the same id, or adds it at the end. */
export function upsertRule(rules: readonly Rule[], rule: Rule): Rule[] {
  return rules.some((existing) => existing.id === rule.id)
    ? rules.map((existing) => (existing.id === rule.id ? rule : existing))
    : [...rules, rule];
}

export function removeRule(rules: readonly Rule[], id: string): Rule[] {
  return rules.filter((rule) => rule.id !== id);
}

/** What is missing before a rule can be saved. */
export function validateRule(title: string, body: string): { title: string | null; body: string | null } {
  return {
    title: title.trim() === "" ? "Give the rule a name." : null,
    body: body.trim() === "" ? "Write what the agent should do." : null,
  };
}
