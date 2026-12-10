import { extensionsLabel } from "@/features/lsp/lib/settings";
import type { LanguageServerEntry } from "@/shared/types";
import { Button } from "@/shared/ui";

export type ServerRowProps = {
  entry: LanguageServerEntry;
  isSaving: boolean;
  onToggle: (enabled: boolean) => void;
  /** Only for servers the user added. */
  onRemove?: () => void;
};

/** One language server: what it is for, whether it is found, and the switch that lets baddy use it. */
export function ServerRow({ entry, isSaving, onToggle, onRemove }: ServerRowProps) {
  const { server, enabled, installed } = entry;
  return (
    <li className="flex items-start gap-3 rounded-lg border p-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-sm font-medium">
          {server.name} <span className="font-normal text-muted-foreground">{extensionsLabel(server)}</span>
        </p>
        {installed ? (
          <p className="text-xs text-muted-foreground">Found: {server.command}</p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Not found on this computer.{" "}
            {server.installHint !== null ? (
              <>
                Install it with <code className="rounded bg-muted px-1 py-0.5">{server.installHint}</code>
              </>
            ) : (
              <>
                Make sure <code className="rounded bg-muted px-1 py-0.5">{server.command}</code> can be run.
              </>
            )}
          </p>
        )}
      </div>
      {onRemove && (
        <Button variant="ghost" size="sm" isDisabled={isSaving} onPress={onRemove}>
          Remove
        </Button>
      )}
      <Button
        variant={enabled ? "default" : "outline"}
        size="sm"
        aria-pressed={enabled}
        aria-label={`${enabled ? "Turn off" : "Turn on"} ${server.name}`}
        isDisabled={isSaving}
        onPress={() => {
          onToggle(!enabled);
        }}
      >
        {enabled ? "On" : "Off"}
      </Button>
    </li>
  );
}
