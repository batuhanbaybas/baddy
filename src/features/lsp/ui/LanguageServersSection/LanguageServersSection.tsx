import { codeHelpSettings, isCodeHelpOn } from "@/features/lsp/lib/settings";
import { useLanguageServers } from "@/features/lsp/model/useLanguageServers";
import { ServerRow } from "@/features/lsp/ui/LanguageServersSection/ServerRow";
import { Button, InlineNotice, SettingsSection } from "@/shared/ui";

/**
 * Settings card for code help: hover over code to see what it is, jump to where it is defined and see its errors.
 * One switch, off until the user turns it on, because the helper programs read (and sometimes run) the project's code.
 */
export function LanguageServersSection() {
  const { entries, isLoading, save, isSaving } = useLanguageServers();
  const isOn = entries !== null && isCodeHelpOn(entries);

  return (
    <SettingsSection
      title="Code help"
      description="Hover over code to see what it is, jump to where it is defined and see its errors."
      action={
        <Button
          variant={isOn ? "default" : "outline"}
          size="sm"
          aria-pressed={isOn}
          isDisabled={entries === null || isSaving}
          onPress={() => {
            if (entries !== null) save(codeHelpSettings(entries, !isOn));
          }}
        >
          {isOn ? "On" : "Off"}
        </Button>
      }
    >
      <InlineNotice tone="warning">
        Code help runs helper programs that read the project's code and may run parts of it (build scripts, plugins).
        Turn it on only for projects you trust.
      </InlineNotice>
      {isLoading && <p className="text-sm text-muted-foreground">Looking for helper programs…</p>}
      {entries !== null && (
        <ul className="flex flex-col gap-2" aria-label="Languages">
          {entries
            .filter((entry) => entry.builtin)
            .map((entry) => (
              <ServerRow key={entry.server.id} entry={entry} />
            ))}
        </ul>
      )}
    </SettingsSection>
  );
}
