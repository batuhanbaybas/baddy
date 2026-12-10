import { describe, expect, it } from "vitest";
import { repoNameFromUrl, validateRepoUrl } from "./clone";

describe("repoNameFromUrl", () => {
  it("takes the last part without .git and trailing slashes", () => {
    expect(repoNameFromUrl("https://github.com/a/baddy.git")).toBe("baddy");
    expect(repoNameFromUrl("git@github.com:a/my_app/")).toBe("my_app");
    expect(repoNameFromUrl("https://host/a/we ird$")).toBe("we-ird");
    expect(repoNameFromUrl("https://host/..")).toBeNull();
  });
});

describe("validateRepoUrl", () => {
  it("accepts https, ssh and scp-like addresses", () => {
    for (const url of ["https://github.com/a/b.git", "ssh://git@host/a/b", "git@github.com:a/b.git"]) {
      expect(validateRepoUrl(url)).toBeNull();
    }
  });

  it("explains what is wrong", () => {
    expect(validateRepoUrl("  ")).toContain("Enter the address");
    expect(validateRepoUrl("--upload-pack=x")).toContain("spaces");
    expect(validateRepoUrl("/tmp/repo")).toContain("Use an address");
    expect(validateRepoUrl("https://host/a b")).toContain("spaces");
  });
});
