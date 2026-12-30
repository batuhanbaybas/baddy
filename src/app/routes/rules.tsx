import { createFileRoute } from "@tanstack/react-router";
import { useGoBack } from "@/app/useGoBack";
import { RulesPage } from "@/features/rules";
import { startWindow, useProjectFolders } from "@/features/workspace";

/** A full-window page, outside the workbench layout. */
export const Route = createFileRoute("/rules")({
  // The projects a rule can be limited to come from the saved state.
  loader: async () => {
    await startWindow();
  },
  component: RulesRoute,
});

function RulesRoute() {
  const goBack = useGoBack();
  const projects = useProjectFolders();
  return <RulesPage projects={projects} onBack={goBack} />;
}
