import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { groupedShortcuts } from "@/app/shortcuts";
import { PageLayout, ShortcutList } from "@/shared/ui";

/** A full-window page, outside the workbench layout. */
export const Route = createFileRoute("/shortcuts")({
  component: ShortcutsRoute,
});

function ShortcutsRoute() {
  const navigate = useNavigate();
  return (
    <PageLayout
      title="Keyboard shortcuts"
      description="Everything you do often has a shortcut, so reviewing stays on the keyboard."
      backLabel="Back to workspace"
      onBack={() => {
        void navigate({ to: "/" });
      }}
    >
      <ShortcutList groups={groupedShortcuts()} />
    </PageLayout>
  );
}
