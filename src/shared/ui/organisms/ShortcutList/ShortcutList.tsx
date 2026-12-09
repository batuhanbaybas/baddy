import { isApplePlatform, shortcutKeys } from "@/shared/lib";
import { Kbd, KbdGroup } from "@/shared/ui/primitives";
import { SettingsSection } from "@/shared/ui/molecules/SettingsSection";

export type ShortcutListItem = {
  /** CodeMirror key notation, e.g. "Mod-Shift-n". */
  key: string;
  description: string;
};

export type ShortcutListGroup = {
  title: string;
  items: readonly ShortcutListItem[];
};

export type ShortcutListProps = {
  groups: readonly ShortcutListGroup[];
};

/** Keyboard shortcuts as one titled card per group, each row a description and its key caps for the user's platform (⌘ or Ctrl). */
export function ShortcutList({ groups }: ShortcutListProps) {
  const isApple = isApplePlatform(navigator.userAgent);

  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <SettingsSection key={group.title} title={group.title}>
          <ul className="flex flex-col divide-y">
            {group.items.map(({ key, description }) => (
              <li key={key} className="flex items-center justify-between gap-4 py-2 text-sm first:pt-0 last:pb-0">
                <span>{description}</span>
                <KbdGroup>
                  {shortcutKeys(key, isApple).map((cap) => (
                    <Kbd key={cap}>{cap}</Kbd>
                  ))}
                </KbdGroup>
              </li>
            ))}
          </ul>
        </SettingsSection>
      ))}
    </div>
  );
}
