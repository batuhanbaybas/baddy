import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { SettingsPage } from "@/features/preferences";

/** A full-window page, outside the workbench layout. */
export const Route = createFileRoute("/settings")({
  component: SettingsRoute,
});

function SettingsRoute() {
  const navigate = useNavigate();
  return (
    <SettingsPage
      onBack={() => {
        void navigate({ to: "/" });
      }}
    />
  );
}
