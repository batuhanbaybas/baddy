import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AgentsPage } from "@/features/agent";

/** A full-window page, outside the workbench layout. */
export const Route = createFileRoute("/agents")({
  component: AgentsRoute,
});

function AgentsRoute() {
  const navigate = useNavigate();
  return (
    <AgentsPage
      onBack={() => {
        void navigate({ to: "/" });
      }}
    />
  );
}
