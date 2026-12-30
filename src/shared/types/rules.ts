/** Same shapes as src-tauri/src/persistence/rules.rs. A rule is a standing instruction for the agent. */
export type Rule = {
  id: string;
  title: string;
  body: string;
  enabled: boolean;
  /** The project folder the rule is for; `null` = every project. */
  projectPath: string | null;
};

export type RulesFile = { version: 1; rules: Rule[] };
