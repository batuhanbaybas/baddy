// Public API of the preferences feature — the only export surface.
export {
  useAccentColor,
  useColorSchemePreference,
  useDiffStyle,
  useEditorFontSize,
  useSetAccentColor,
} from "./model/store";
export type { DiffStyle } from "./model/preferences";
export { SettingsPage } from "./ui/SettingsPage";
