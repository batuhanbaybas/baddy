import { Keyboard } from "lucide-react";
import { isApplePlatform, shortcutKeys } from "@/shared/lib";
import { Kbd, KbdGroup, Popover, PopoverDialog, PopoverTrigger } from "@/shared/ui/primitives";
import { NavMenuItem } from "@/shared/ui/organisms/NavMenu";

export type ShortcutsMenuItem = {
  /** CodeMirror key notation, e.g. "Mod-Shift-n". */
  key: string;
  description: string;
};

export type ShortcutsMenuProps = {
  shortcuts: readonly ShortcutsMenuItem[];
};

/** A NavMenu row that opens a popover listing keyboard shortcuts, written for the user's platform (⌘ or Ctrl). */
export function ShortcutsMenu({ shortcuts }: ShortcutsMenuProps) {
  const isApple = isApplePlatform(navigator.userAgent);

  return (
    <PopoverTrigger>
      <NavMenuItem icon={<Keyboard aria-hidden />} label="Keyboard shortcuts" />
      <Popover placement="right top" className="w-auto">
        <PopoverDialog aria-label="Keyboard shortcuts">
          <ul className="flex min-w-64 flex-col gap-2">
            {shortcuts.map(({ key, description }) => (
              <li key={key} className="flex items-center justify-between gap-4 text-sm">
                <span>{description}</span>
                <KbdGroup>
                  {shortcutKeys(key, isApple).map((cap) => (
                    <Kbd key={cap}>{cap}</Kbd>
                  ))}
                </KbdGroup>
              </li>
            ))}
          </ul>
        </PopoverDialog>
      </Popover>
    </PopoverTrigger>
  );
}
