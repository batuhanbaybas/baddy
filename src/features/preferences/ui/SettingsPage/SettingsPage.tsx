import { Monitor, Moon, Sun } from "lucide-react";
import { LanguageServersSection } from "@/features/lsp";
import {
  useAccentColor,
  useColorSchemePreference,
  useEditorFontSize,
  useSetAccentColor,
  useSetColorScheme,
  useSetEditorFontSize,
} from "@/features/preferences/model/store";
import { EDITOR_FONT_SIZES, isColorSchemePreference, isEditorFontSize, type ColorSchemePreference } from "@/shared/lib";
import { AccentColorPicker, OptionCardGroup, PageLayout, SettingsSection, type OptionCard } from "@/shared/ui";

const schemeOptions: readonly OptionCard<ColorSchemePreference>[] = [
  {
    id: "system",
    title: "Same as my computer",
    description: "Switches between light and dark with macOS.",
    icon: <Monitor aria-hidden />,
  },
  { id: "light", title: "Light", description: "Always light.", icon: <Sun aria-hidden /> },
  { id: "dark", title: "Dark", description: "Always dark. Easier on the eyes at night.", icon: <Moon aria-hidden /> },
];

/** The Settings page: how the app looks, how code is read. Each topic is one card. */
export function SettingsPage({ onBack }: { onBack: () => void }) {
  const accentColor = useAccentColor();
  const setAccentColor = useSetAccentColor();
  const colorScheme = useColorSchemePreference();
  const setColorScheme = useSetColorScheme();
  const fontSize = useEditorFontSize();
  const setFontSize = useSetEditorFontSize();

  return (
    <PageLayout
      title="Settings"
      description="Make baddy yours. Changes apply at once and are remembered."
      backLabel="Back to workspace"
      onBack={onBack}
    >
      <SettingsSection title="Appearance" description="Light or dark, and the color used across the app.">
        <OptionCardGroup
          label="Light or dark"
          inline
          options={schemeOptions}
          value={colorScheme}
          onChange={(next) => {
            if (isColorSchemePreference(next)) setColorScheme(next);
          }}
        />
        <AccentColorPicker value={accentColor} onChange={setAccentColor} label="Theme color" />
      </SettingsSection>
      <SettingsSection title="Code text size" description="How large code looks in the editor and in changes.">
        <OptionCardGroup
          label="Code text size"
          hideLabel
          inline
          options={EDITOR_FONT_SIZES.map(({ px, name }) => ({
            id: String(px),
            title: name,
            description: `${String(px)} px`,
          }))}
          value={String(fontSize)}
          onChange={(next) => {
            const px = Number(next);
            if (isEditorFontSize(px)) setFontSize(px);
          }}
        />
      </SettingsSection>
      <LanguageServersSection />
    </PageLayout>
  );
}
