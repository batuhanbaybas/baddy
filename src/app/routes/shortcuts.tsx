import { createFileRoute } from "@tanstack/react-router";
import { useGoBack } from "@/app/useGoBack";
import { groupedShortcuts } from "@/app/shortcuts";
import { PageLayout, ShortcutList } from "@/shared/ui";

/** A full-window page, outside the workbench layout. */
export const Route = createFileRoute("/shortcuts")({
  component: ShortcutsRoute,
});

function ShortcutsRoute() {
  const goBack = useGoBack();
  return (
    <PageLayout
      title="Keyboard shortcuts"
      description="Everything you do often has a shortcut, so reviewing stays on the keyboard."
      backLabel="Back"
      onBack={goBack}
    >
      <ShortcutList groups={groupedShortcuts()} />
    </PageLayout>
  );
}
