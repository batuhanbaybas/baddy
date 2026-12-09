import { useAccentColor, useSetAccentColor } from "@/features/preferences/model/store";
import { AccentColorPicker, PageLayout, SettingsSection } from "@/shared/ui";

/** The Settings page: how the app looks (theme color today); more sections land here as preferences are added. */
export function SettingsPage({ onBack }: { onBack: () => void }) {
  const accentColor = useAccentColor();
  const setAccentColor = useSetAccentColor();

  return (
    <PageLayout
      title="Settings"
      description="Make baddy yours. Changes apply at once and are remembered."
      backLabel="Back to workspace"
      onBack={onBack}
    >
      <SettingsSection
        title="Theme color"
        description="Used for buttons, selected items, links and focus rings across the app."
      >
        <AccentColorPicker value={accentColor} onChange={setAccentColor} label="Color" />
      </SettingsSection>
    </PageLayout>
  );
}
