import type { ClaudeAccount } from "@/shared/types";

export type AccountStatus = {
  tone: "neutral" | "success" | "warning" | "destructive";
  label: string;
};

/** The badge for the account: green when the agent can be used, otherwise what is missing. */
export function accountStatus(account: ClaudeAccount | undefined): AccountStatus {
  if (!account) return { tone: "neutral", label: "Checking…" };
  switch (account.state) {
    case "signedIn":
      return { tone: "success", label: "Connected" };
    case "signedOut":
      return { tone: "warning", label: "Not signed in" };
    case "notInstalled":
      return { tone: "destructive", label: "Claude Code not installed" };
  }
}

/** The signed-in details as label / value rows; empty when nobody is signed in. */
export function accountRows(account: ClaudeAccount | undefined): { label: string; value: string }[] {
  if (account?.state !== "signedIn") return [];
  const rows = [{ label: "Account", value: account.email ?? "Signed in" }];
  if (account.plan) rows.push({ label: "Plan", value: account.plan });
  return rows;
}
