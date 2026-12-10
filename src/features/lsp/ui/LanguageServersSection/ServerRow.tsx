import { extensionsLabel } from "@/features/lsp/lib/settings";
import type { LanguageServerEntry } from "@/shared/types";

export type ServerRowProps = { entry: LanguageServerEntry };

/** One language: what it covers and whether its helper program was found on this computer. */
export function ServerRow({ entry: { server, installed } }: ServerRowProps) {
  return (
    <li className="flex flex-col gap-0.5 rounded-lg border p-3">
      <p className="text-sm font-medium">
        {server.name} <span className="font-normal text-muted-foreground">{extensionsLabel(server)}</span>
      </p>
      {installed ? (
        <p className="text-xs text-muted-foreground">Ready</p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Not found on this computer.
          {server.installHint !== null && (
            <>
              {" "}
              Install it with <code className="rounded bg-muted px-1 py-0.5">{server.installHint}</code>
            </>
          )}
        </p>
      )}
    </li>
  );
}
