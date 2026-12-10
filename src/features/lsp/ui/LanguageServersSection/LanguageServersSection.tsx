import { useState } from "react";
import { Plus } from "lucide-react";
import { withCustomServer, withEnabled, withoutCustomServer } from "@/features/lsp/lib/settings";
import { useLanguageServers } from "@/features/lsp/model/useLanguageServers";
import { AddServerForm } from "@/features/lsp/ui/LanguageServersSection/AddServerForm";
import { ServerRow } from "@/features/lsp/ui/LanguageServersSection/ServerRow";
import { Button, Dialog, InlineNotice, SettingsSection } from "@/shared/ui";

/**
 * Settings card for language servers: the programs that explain code (what a name is, where it is defined,
 * what is wrong with it). Each one is off until the user turns it on, because a server reads, and sometimes
 * runs, the code of the project it works on.
 */
export function LanguageServersSection() {
  const { entries, isLoading, save, saveAndWait, isSaving } = useLanguageServers();
  const [isAdding, setIsAdding] = useState(false);

  return (
    <SettingsSection
      title="Language servers"
      description="Hover over code to see what it is, jump to where it is defined and see its errors."
      action={
        <Button
          variant="outline"
          size="sm"
          isDisabled={entries === null}
          onPress={() => {
            setIsAdding(true);
          }}
        >
          <Plus aria-hidden />
          Add server
        </Button>
      }
    >
      <InlineNotice tone="warning">
        A language server reads the project's code and may run parts of it (build scripts, plugins). Turn on only the
        ones you trust for the projects you open.
      </InlineNotice>
      {isLoading && <p className="text-sm text-muted-foreground">Looking for language servers…</p>}
      {entries !== null && (
        <ul className="flex flex-col gap-2" aria-label="Language servers">
          {entries.map((entry) => (
            <ServerRow
              key={entry.server.id}
              entry={entry}
              isSaving={isSaving}
              onToggle={(enabled) => {
                save(withEnabled(entries, entry.server.id, enabled));
              }}
              {...(entry.builtin
                ? {}
                : {
                    onRemove: () => {
                      save(withoutCustomServer(entries, entry.server.id));
                    },
                  })}
            />
          ))}
        </ul>
      )}
      <Dialog isOpen={isAdding} onOpenChange={setIsAdding}>
        {entries !== null && (
          <AddServerForm
            takenIds={entries.map((entry) => entry.server.id)}
            onAdd={(server) => saveAndWait(withCustomServer(entries, server))}
            onDone={() => {
              setIsAdding(false);
            }}
          />
        )}
      </Dialog>
    </SettingsSection>
  );
}
