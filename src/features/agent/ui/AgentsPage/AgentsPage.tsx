import type { ReactNode } from "react";
import { Bot, LoaderCircle, LogIn, LogOut, RefreshCw, X } from "lucide-react";
import { accountRows, accountStatus } from "@/features/agent/lib/claudeAccount";
import { AgentModelsSection } from "@/features/agent/ui/AgentModelsSection";
import { useSelectedAgentId, useSetSelectedAgent } from "@/features/agent/model/modelPreferences";
import { useAgentCatalog } from "@/features/agent/model/useAgentCatalog";
import {
  useCancelClaudeSignIn,
  useClaudeAccount,
  useClaudeSignIn,
  useClaudeSignOut,
} from "@/features/agent/model/useClaudeAccount";
import { Button, Grid, GridItem, InlineNotice, PageLayout, SelectField, StatusBadge } from "@/shared/ui";

const signInSteps = [
  "Press “Sign in with Claude”.",
  "Approve baddy’s access in the browser window that opens.",
  "Come back here. The page updates by itself.",
];

function Card({ children, labelledBy }: { children: ReactNode; labelledBy: string }) {
  return (
    <section aria-labelledby={labelledBy} className="flex flex-col gap-5 rounded-xl border bg-card p-5 shadow-xs">
      {children}
    </section>
  );
}

/**
 * The Agents page: where the user manages the agent. baddy provides no account; the user signs in with their
 * own Claude account (Claude Code's own browser login). Only Claude is supported for now.
 */
export function AgentsPage({ onBack }: { onBack: () => void }) {
  const account = useClaudeAccount();
  const catalog = useAgentCatalog();
  const signIn = useClaudeSignIn();
  const cancel = useCancelClaudeSignIn();
  const signOut = useClaudeSignOut();
  const status = accountStatus(account.data);
  const rows = accountRows(account.data);
  const state = account.data?.state;
  const error = signIn.error ?? signOut.error ?? (account.isError ? account.error : null);
  const agents = catalog.status === "ready" ? catalog.agents : [];
  const selectedAgentId = useSelectedAgentId();
  const setSelectedAgent = useSetSelectedAgent();
  const agent = agents.find((candidate) => candidate.id === selectedAgentId) ?? agents[0];

  return (
    <PageLayout title="Agents" backLabel="Back to workspace" onBack={onBack}>
      <div className="flex flex-col gap-6">
        <p className="max-w-prose text-sm text-muted-foreground">
          baddy sends your review feedback to an AI agent. The agent works with your own account, so baddy never asks
          for a password and never sees one.
        </p>
        {agents.length > 0 && (
          <div className="max-w-sm">
            <SelectField
              label="Agent"
              description="The message box talks to this agent."
              options={agents.map((candidate) => ({ id: candidate.id, label: candidate.name }))}
              value={agent?.id ?? null}
              onChange={setSelectedAgent}
            />
          </div>
        )}
        <Grid gap="lg">
          <GridItem span={{ base: 12, lg: 7 }}>
            <Card labelledBy="claude-heading">
              <header className="flex flex-wrap items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Bot aria-hidden className="size-5" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <h2 id="claude-heading" className="text-base font-medium">
                    Claude
                  </h2>
                  <StatusBadge tone={status.tone} label={status.label} />
                </div>
                {state === "signedIn" && (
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
                )}
              </header>
              {error && (
                <InlineNotice tone="destructive" className="rounded-md border">
                  {error.message}
                </InlineNotice>
              )}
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
                <p className="text-sm text-muted-foreground">
                  Ready. Write to the agent in the message box under the editor.
                </p>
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
                    baddy uses Claude Code on this computer to talk to Claude. Install it from claude.com/claude-code,
                    then check again.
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
            </Card>
          </GridItem>
          {agent && (
            <GridItem span={{ base: 12, lg: 5 }}>
              <Card labelledBy="options-heading">
                <div className="flex flex-col gap-1">
                  <h2 id="options-heading" className="text-base font-medium">
                    In the message box
                  </h2>
                  <p className="text-sm text-muted-foreground">What you can choose before you send.</p>
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Mode</h3>
                  <ul className="flex flex-col gap-3">
                    {agent.modes.map((mode) => (
                      <li key={mode.id} className="flex flex-col text-sm">
                        <span className="font-medium">{mode.name}</span>
                        <span className="text-muted-foreground">{mode.description}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <AgentModelsSection agent={agent} />
              </Card>
            </GridItem>
          )}
        </Grid>
      </div>
    </PageLayout>
  );
}
