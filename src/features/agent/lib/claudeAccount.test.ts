import { describe, expect, it } from "vitest";
import type { ClaudeAccount } from "@/shared/types";
import { accountRows, accountStatus } from "./claudeAccount";

const account = (overrides: Partial<ClaudeAccount>): ClaudeAccount => ({
  state: "signedOut",
  email: null,
  plan: null,
  ...overrides,
});

describe("accountStatus", () => {
  it("is neutral while the account is being checked", () => {
    expect(accountStatus(undefined).tone).toBe("neutral");
  });

  it("is green only when connected", () => {
    expect(accountStatus(account({ state: "signedIn" }))).toEqual({ tone: "success", label: "Connected" });
    expect(accountStatus(account({})).tone).toBe("warning");
    expect(accountStatus(account({ state: "notInstalled" })).tone).toBe("destructive");
  });
});

describe("accountRows", () => {
  it("lists who is signed in and the plan", () => {
    expect(accountRows(account({ state: "signedIn", email: "a@b.c", plan: "Claude Pro" }))).toEqual([
      { label: "Account", value: "a@b.c" },
      { label: "Plan", value: "Claude Pro" },
    ]);
  });

  it("skips missing details and is empty when nobody is signed in", () => {
    expect(accountRows(account({ state: "signedIn" }))).toEqual([{ label: "Account", value: "Signed in" }]);
    expect(accountRows(account({}))).toEqual([]);
    expect(accountRows(undefined)).toEqual([]);
  });
});
