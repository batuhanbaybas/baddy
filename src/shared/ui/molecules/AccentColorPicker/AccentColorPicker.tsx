import { Label, RadioButton, RadioField, RadioGroup } from "react-aria-components";
import { Check } from "lucide-react";
import { ACCENT_COLORS, accentColorLabel, cn, isAccentColor, type AccentColor } from "@/shared/lib";

export type AccentColorPickerProps = {
  value: AccentColor;
  onChange: (color: AccentColor) => void;
  /** Visible label above the swatches. */
  label?: string;
  className?: string;
};

/**
 * A row of accent color swatches (a radio group: arrow keys move, the selection follows).
 * Each swatch renders its own `data-accent-color`, so it shows the real token color from global.css.
 */
export function AccentColorPicker({ value, onChange, label = "Accent color", className }: AccentColorPickerProps) {
  return (
    <RadioGroup
      value={value}
      onChange={(next) => {
        if (isAccentColor(next)) onChange(next);
      }}
      orientation="horizontal"
      className={cn("flex flex-col gap-2", className)}
    >
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      <div className="flex flex-wrap gap-2">
        {ACCENT_COLORS.map((color) => (
          <RadioField key={color} value={color} aria-label={accentColorLabel(color)}>
            <RadioButton
              data-accent-color={color}
              className="group/swatch flex size-7 cursor-default items-center justify-center rounded-full bg-primary text-primary-foreground ring-offset-2 ring-offset-popover outline-none data-focus-visible:ring-2 data-focus-visible:ring-ring data-hovered:brightness-95 data-selected:ring-2 data-selected:ring-foreground/40"
            >
              <Check aria-hidden className="size-4 opacity-0 group-data-selected/swatch:opacity-100" />
            </RadioButton>
          </RadioField>
        ))}
      </div>
    </RadioGroup>
  );
}
