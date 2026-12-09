import { Bot, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { useSelectedAgentId, useSetSelectedAgent } from "@/features/agent/model/modelPreferences";
import { useAgentCatalog } from "@/features/agent/model/useAgentCatalog";
import { findUpcomingAgent } from "@/features/agent/lib/agentStatus";
import { AgentDetail } from "@/features/agent/ui/AgentDetail";
import { AgentList } from "@/features/agent/ui/AgentList";
import { UpcomingAgentDetail } from "@/features/agent/ui/UpcomingAgentDetail";
import { EmptyState, Grid, GridItem, PageLayout, useErrorToast } from "@/shared/ui";

/**
 * The Agents page: pick an agent on the left (the message box uses it), manage it on the right. Each agent
 * brings its own connection steps; models and modes look the same for all of them.
 */
export function AgentsPage({ onBack }: { onBack: () => void }) {
  const catalog = useAgentCatalog();
  const selectedAgentId = useSelectedAgentId();
  const setSelectedAgent = useSetSelectedAgent();
  useErrorToast(catalog.status === "error" ? catalog.error : null);
  const agents = catalog.status === "ready" ? catalog.agents : [];
  // A planned agent can be looked at, but it never becomes the one the message box uses.
  const [previewId, setPreviewId] = useState<string | null>(null);
  const upcoming = findUpcomingAgent(previewId);
  const agent = agents.find((candidate) => candidate.id === selectedAgentId) ?? agents[0];

  return (
    <PageLayout
      title="Agents"
      description="Agents write the code you review. Choose the one the message box talks to, then connect it with your own account."
      backLabel="Back to workspace"
      onBack={onBack}
    >
      {agent ? (
        <Grid gap="lg">
          <GridItem span={{ base: 12, xl: 4 }} className="flex flex-col gap-2">
            <AgentList
              agents={agents}
              selectedId={upcoming?.id ?? agent.id}
              onSelect={(id) => {
                if (findUpcomingAgent(id)) {
                  setPreviewId(id);
                } else {
                  setPreviewId(null);
                  setSelectedAgent(id);
                }
              }}
            />
            <p className="px-1 text-xs text-muted-foreground">
              {upcoming
                ? `${upcoming.name} is not supported yet. The message box keeps using ${agent.name}.`
                : "The selected agent is the one the message box uses."}
            </p>
          </GridItem>
          <GridItem span={{ base: 12, xl: 8 }}>
            {upcoming ? <UpcomingAgentDetail agent={upcoming} /> : <AgentDetail key={agent.id} agent={agent} />}
          </GridItem>
        </Grid>
      ) : (
        <EmptyState
          icon={
            catalog.status === "loading" ? <LoaderCircle aria-hidden className="animate-spin" /> : <Bot aria-hidden />
          }
          title={catalog.status === "loading" ? "Loading agents…" : "No agents available"}
          description={
            catalog.status === "error" ? catalog.error.message : "Agents show up here once baddy knows them."
          }
        />
      )}
    </PageLayout>
  );
}
