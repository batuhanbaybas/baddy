import { useId, type ReactNode } from "react";

export type SettingsSectionProps = {
  title: string;
  /** One plain sentence on what the section is for. */
  description?: string;
  /** A control at the end of the header (Refresh, Sign out…). */
  action?: ReactNode;
  children: ReactNode;
};

/** A titled card on a settings page: header (title, description, action) and the section's controls below. */
export function SettingsSection({ title, description, action, children }: SettingsSectionProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-xs">
      <header className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 id={headingId} className="text-sm font-semibold">
            {title}
          </h3>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
