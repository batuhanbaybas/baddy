import type { ReactNode } from "react"
import { cn } from "cn"
import {
  CheckboxButton,
  CheckboxField,
  Text,
  type CheckboxFieldProps,
} from "react-aria-components"
import { CheckIcon } from "lucide-react"

type CheckboxProps = Omit<CheckboxFieldProps, "children"> & {
  /** The label; the whole row (box and label) is the click target. */
  children: ReactNode
  /** A plain sentence under the label. */
  description?: ReactNode
}

// baddy: built on React Aria's CheckboxField + CheckboxButton (the current API; `Checkbox` is deprecated there),
// with the label and an optional description in the component, so a row needs no extra markup.
function Checkbox({ className, children, description, ...props }: CheckboxProps) {
  return (
    <CheckboxField
      data-slot="checkbox"
      className={cn("group flex flex-col gap-0.5", className)}
      {...props}
    >
      <CheckboxButton className="flex cursor-pointer items-start gap-3 text-sm font-medium group-data-[disabled]:cursor-not-allowed group-data-[disabled]:opacity-50">
        {({ isSelected, isFocusVisible }) => (
          <>
            <span
              data-slot="checkbox-box"
              data-selected={isSelected || undefined}
              data-focus-visible={isFocusVisible || undefined}
              className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input transition-colors data-focus-visible:border-ring data-focus-visible:ring-3 data-focus-visible:ring-ring/50 data-selected:border-primary data-selected:bg-primary data-selected:text-primary-foreground dark:bg-input/30 dark:data-selected:bg-primary"
            >
              {isSelected && <CheckIcon aria-hidden className="size-3.5" />}
            </span>
            <span className="min-w-0">{children}</span>
          </>
        )}
      </CheckboxButton>
      {description && (
        <Text slot="description" className="pl-7 text-sm text-muted-foreground">
          {description}
        </Text>
      )}
    </CheckboxField>
  )
}

export { Checkbox }
