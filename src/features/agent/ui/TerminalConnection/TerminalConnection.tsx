import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, LoaderCircle, LogIn, RefreshCw, X } from "lucide-react";
import { openExternalLink } from "@/features/agent/api/agents";
import { agentsQueryOptions } from "@/features/agent/api/queries";
import { useAgentLogin, useAgentSignIn, useCancelAgentSignIn } from "@/features/agent/model/useAgentLogin";
import { queryKeys } from "@/lib/tauri";
import { Button, SettingsSection, useErrorToast } from "@/shared/ui";
import type { Connection } from "@/shared/types";

type Terminal = Extract<Connection, { kind: "terminal" }>;

function Command({ children }: { children: string }) {
  return (
    <code data-selectable className="block rounded-md bg-muted px-3 py-2 font-mono text-xs break-all">
      {children}
    </code>
  );
}

/**
 * How an agent that signs in on its own reaches the user's account: install its program, sign in once in a
 * terminal, come back. baddy never sees the login; it can only tell whether the program is installed.
 */
export function TerminalConnection({
  agentId,
  name,
  installed,
  connection,
}: {
  agentId: string;
  name: string;
  installed: boolean;
  connection: Terminal;
}) {
  const queryClient = useQueryClient();
  const login = useAgentLogin(agentId, connection.canCheck && installed);
  const signIn = useAgentSignIn(agentId);
  const cancel = useCancelAgentSignIn();
  useErrorToast(signIn.error);
  const signedIn = login.data === "signedIn";
  const check = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: agentsQueryOptions().queryKey }),
      queryClient.invalidateQueries({ queryKey: queryKeys.agentLogin(agentId) }),
    ]);
  };
  return (
    <SettingsSection
      title="Connection"
      description={`baddy uses your own ${name} account through its program on this computer. It never asks for a password.`}
    >
      {signedIn ? (
        <p className="text-sm text-muted-foreground">
          Signed in. Write to the agent in the message box under the editor.
        </p>
      ) : installed ? (
        <p className="text-sm text-muted-foreground">
          {name} is installed.{" "}
          {connection.canSignIn
            ? "Sign in with your account; baddy opens the sign-in for you."
            : "If you have not signed in yet, run the command below once in a terminal."}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">{name} is not installed on this computer yet.</p>
      )}
      {signIn.isPending && (
        <div className="flex flex-col gap-3 rounded-lg bg-muted/50 p-4">
          <p role="status" className="flex items-center gap-2 text-sm">
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
            Waiting for you in the browser…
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
      )}
      {connection.canSignIn && !signIn.isPending && !signedIn && (
        <Button
          className="self-start"
          onPress={() => {
            signIn.mutate();
          }}
        >
          <LogIn aria-hidden />
          Sign in with {name}
        </Button>
      )}
      <ol className="flex flex-col gap-3 text-sm">
        {!installed && (
          <li className="flex flex-col gap-1.5">
            <span>1. Install it in a terminal:</span>
            <Command>{connection.install}</Command>
          </li>
        )}
        <li className="flex flex-col gap-1.5">
          <span>
            {installed
              ? connection.canSignIn
                ? "Or sign in yourself in a terminal:"
                : "Sign in (once):"
              : "2. Sign in (once):"}
          </span>
          <Command>{connection.signIn}</Command>
        </li>
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onPress={() => {
            void check();
          }}
        >
          <RefreshCw aria-hidden />
          Check again
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onPress={() => {
            void openExternalLink(connection.docsUrl);
          }}
        >
          <ExternalLink aria-hidden />
          Setup guide
        </Button>
      </div>
    </SettingsSection>
  );
}
