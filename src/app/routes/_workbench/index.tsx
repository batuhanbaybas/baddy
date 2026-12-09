import { createFileRoute } from "@tanstack/react-router";
import { AgentPanel } from "@/features/agent";
import { useActiveWorkspaceId } from "@/features/workspace";

export const Route = createFileRoute("/_workbench/")({
  component: AgentRoute,
});

function AgentRoute() {
  return <AgentPanel workspaceId={useActiveWorkspaceId()} />;
}
