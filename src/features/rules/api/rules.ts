import { call } from "@/lib/tauri";
import type { RulesFile } from "@/shared/types";

export function loadRules(): Promise<RulesFile | null> {
  return call<RulesFile | null>("load_rules");
}

export function saveRules(rules: RulesFile): Promise<void> {
  return call<undefined>("save_rules", { rules });
}
