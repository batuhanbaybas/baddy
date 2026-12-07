import { createFileRoute } from "@tanstack/react-router";
import { AgentPanel } from "@/features/agent";

export const Route = createFileRoute("/_workbench/")({
  component: AgentPanel,
});
