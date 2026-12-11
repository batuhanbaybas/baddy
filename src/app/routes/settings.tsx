import { createFileRoute } from "@tanstack/react-router";
import { useGoBack } from "@/app/useGoBack";
import { SettingsPage } from "@/features/preferences";

/** A full-window page, outside the workbench layout. */
export const Route = createFileRoute("/settings")({
  component: SettingsRoute,
});

function SettingsRoute() {
  const goBack = useGoBack();
  return <SettingsPage onBack={goBack} />;
}
