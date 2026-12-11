import { createFileRoute } from "@tanstack/react-router";
import { useGoBack } from "@/app/useGoBack";
import { AgentsPage } from "@/features/agent";

/** A full-window page, outside the workbench layout. */
export const Route = createFileRoute("/agents")({
  component: AgentsRoute,
});

function AgentsRoute() {
  const goBack = useGoBack();
  return <AgentsPage onBack={goBack} />;
}
