import { describe, expect, it } from "vitest";
import { deletableBranches, validateBranchName } from "./branches";

describe("validateBranchName", () => {
  it("accepts ordinary names, with slashes", () => {
    expect(validateBranchName("feature/login", ["main"])).toBeNull();
    expect(validateBranchName("  fix-1  ", ["main"])).toBeNull();
  });

  it("asks for a name and refuses spaces", () => {
    expect(validateBranchName("   ", [])).toMatch(/Enter/);
    expect(validateBranchName("my branch", [])).toMatch(/spaces/);
  });

  it("refuses names git would not accept", () => {
    for (const name of ["-x", "a..b", "a~b", "a:b", "a?b", "a[b", "end.", "end/"]) {
      expect(validateBranchName(name, [])).not.toBeNull();
    }
  });

  it("refuses a name that is taken", () => {
    expect(validateBranchName("main", ["main", "dev"])).toMatch(/already exists/);
  });
});

describe("deletableBranches", () => {
  it("leaves out the checked-out branch", () => {
    expect(deletableBranches(["dev", "main"], "main")).toEqual(["dev"]);
    expect(deletableBranches(["dev", "main"], null)).toEqual(["dev", "main"]);
  });
});
