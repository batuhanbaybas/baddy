import { Palette } from "lucide-react";
import { useAccentColor, useSetAccentColor } from "@/features/preferences/model/store";
import { AccentColorPicker, NavMenuItem, Popover, PopoverDialog, PopoverTrigger } from "@/shared/ui";

/** App menu item that opens the appearance settings (accent color) in a popover. */
export function AppearanceMenu() {
  const accentColor = useAccentColor();
  const setAccentColor = useSetAccentColor();

  return (
    <PopoverTrigger>
      <NavMenuItem icon={<Palette aria-hidden />} label="Appearance" />
      <Popover placement="right top" className="w-auto">
        <PopoverDialog aria-label="Appearance">
          <AccentColorPicker value={accentColor} onChange={setAccentColor} className="max-w-44" />
        </PopoverDialog>
      </Popover>
    </PopoverTrigger>
  );
}
