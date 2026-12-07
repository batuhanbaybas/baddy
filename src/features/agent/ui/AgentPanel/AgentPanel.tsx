import { Sparkles } from "lucide-react";
import { EmptyState, Panel } from "@/shared/ui";

/** Center pane: where the user writes instructions and feedback for the agent. Placeholder for the input. */
export function AgentPanel() {
  return (
    <Panel title="Agent">
      <EmptyState
        icon={<Sparkles aria-hidden />}
        title="Tell the agent what to do"
        description="Your instructions and review feedback for the agent will be written here."
      />
    </Panel>
  );
}
