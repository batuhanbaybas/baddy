import { LoaderCircle, LogIn, LogOut, RefreshCw, X } from "lucide-react";
import { accountRows } from "@/features/agent/lib/claudeAccount";
import {
  useCancelClaudeSignIn,
  useClaudeAccount,
  useClaudeSignIn,
  useClaudeSignOut,
} from "@/features/agent/model/useClaudeAccount";
import { Button, SettingsSection, useErrorToast } from "@/shared/ui";

const signInSteps = [
  "Press “Sign in with Claude”.",
  "Approve baddy’s access in the browser window that opens.",
  "Come back here. The page updates by itself.",
];

/** How baddy reaches Claude: the user's own Claude Code login (baddy never sees a password or token). */
export function ClaudeConnection() {
  const account = useClaudeAccount();
  const signIn = useClaudeSignIn();
  const cancel = useCancelClaudeSignIn();
  const signOut = useClaudeSignOut();
  useErrorToast(signIn.error ?? signOut.error ?? (account.isError ? account.error : null));
  const state = account.data?.state;
  const rows = accountRows(account.data);

  return (
    <SettingsSection
      title="Connection"
      description="baddy uses your own Claude account through Claude Code. It never asks for a password."
      action={
        state === "signedIn" && (
          <Button
            variant="outline"
            size="sm"
            isDisabled={signOut.isPending}
            onPress={() => {
              signOut.mutate();
            }}
          >
            <LogOut aria-hidden />
            Sign out
          </Button>
        )
      }
    >
      {rows.length > 0 && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          {rows.map((row) => (
            <div key={row.label} className="col-span-2 grid grid-cols-subgrid">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="font-medium break-all">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {state === "signedIn" && (
        <p className="text-sm text-muted-foreground">Ready. Write to the agent in the message box under the editor.</p>
      )}
      {state === "signedOut" &&
        (signIn.isPending ? (
          <div className="flex flex-col gap-3 rounded-lg bg-muted/50 p-4">
            <p role="status" className="flex items-center gap-2 text-sm">
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
              Waiting for you in the browser…
            </p>
            <p className="text-sm text-muted-foreground">
              Finish signing in there. Closed the window by mistake? Cancel and try again.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              onPress={() => {
                cancel.mutate();
              }}
            >
              <X aria-hidden />
              Cancel
            </Button>
          </div>
        ) : (
          <>
            <ol className="flex flex-col gap-2 text-sm">
              {signInSteps.map((step, index) => (
                <li key={step} className="flex items-start gap-3">
                  <span
                    aria-hidden
                    className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium"
                  >
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                onPress={() => {
                  signIn.mutate("claudeai");
                }}
              >
                <LogIn aria-hidden />
                Sign in with Claude
              </Button>
              <Button
                variant="ghost"
                onPress={() => {
                  signIn.mutate("console");
                }}
              >
                Use an Anthropic Console account
              </Button>
            </div>
          </>
        ))}
      {state === "notInstalled" && (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            baddy uses Claude Code on this computer to talk to Claude. Install it from claude.com/claude-code, then
            check again.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="self-start"
            isDisabled={account.isFetching}
            onPress={() => {
              void account.refetch();
            }}
          >
            <RefreshCw aria-hidden className={account.isFetching ? "animate-spin" : undefined} />
            Check again
          </Button>
        </div>
      )}
    </SettingsSection>
  );
}
