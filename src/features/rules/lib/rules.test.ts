import { describe, expect, it } from "vitest";
import type { Rule } from "@/shared/types";
import { removeRule, rulesOfScope, upsertRule, validateRule } from "./rules";

const general: Rule = { id: "1", title: "a", body: "b", enabled: true, projectPath: null };
const local: Rule = { ...general, id: "2", projectPath: "/p" };

describe("rules", () => {
  it("separates general rules from a project's own", () => {
    expect(rulesOfScope([general, local], null)).toEqual([general]);
    expect(rulesOfScope([general, local], "/p")).toEqual([local]);
  });

  it("replaces a rule by id or adds it, and removes it", () => {
    expect(upsertRule([general], local)).toEqual([general, local]);
    expect(upsertRule([general, local], { ...general, enabled: false })[0]?.enabled).toBe(false);
    expect(removeRule([general, local], "1")).toEqual([local]);
  });

  it("requires a name and a text", () => {
    expect(validateRule(" ", "")).toEqual({ title: expect.any(String) as string, body: expect.any(String) as string });
    expect(validateRule("a", "b")).toEqual({ title: null, body: null });
  });
});
