import { useState } from "react";
import { Bot, Cpu } from "lucide-react";
import { useAgentDraft } from "@/features/agent/model/draft";
import { buildAgentMessage, resolveSelection, type AgentSelectionInput } from "@/features/agent/model/selection";
import { useAgentCatalog } from "@/features/agent/model/useAgentCatalog";
import { useSendAgentMessage } from "@/features/agent/model/useSendAgentMessage";
import { Composer, ToolbarSelect } from "@/shared/ui";

/**
 * The message box for instructions and feedback to the agent, with agent/model pickers.
 * Everything agent-specific (which agents exist, actually sending) lives in the Rust commands.
 */
export function AgentInput() {
  const catalog = useAgentCatalog();
  const { draft, setDraft } = useAgentDraft();
  const [picked, setPicked] = useState<AgentSelectionInput>({});
  const sendMessage = useSendAgentMessage();

  const agents = catalog.status === "ready" ? catalog.agents : [];
  const selection = resolveSelection(agents, picked);
  const request = buildAgentMessage(selection, draft);
  const models = selection?.agent.models ?? [];

  function send() {
    if (!request) return;
    sendMessage.mutate(request, {
      onSuccess: () => {
        setDraft("");
      },
    });
  }

  return (
    <Composer
      label="Message to the agent"
      submitLabel="Send to agent"
      placeholder="Ask the agent to change something…"
      value={draft}
      onChange={(value) => {
        setDraft(value);
        sendMessage.reset();
      }}
      onSubmit={send}
      canSubmit={request !== null}
      isPending={sendMessage.isPending}
      error={sendMessage.error?.message ?? null}
      toolbar={
        <>
          <ToolbarSelect
            label="Agent"
            icon={<Bot aria-hidden />}
            options={agents.map((agent) => ({ id: agent.id, label: agent.name }))}
            value={selection?.agent.id ?? null}
            onChange={(agentId) => {
              setPicked({ agentId });
            }}
            placeholder={
              catalog.status === "error"
                ? "Agents unavailable"
                : catalog.status === "loading"
                  ? "Loading agents…"
                  : "No agents"
            }
            isDisabled={agents.length === 0}
          />
          {selection && models.length > 1 && (
            <ToolbarSelect
              label="Model"
              icon={<Cpu aria-hidden />}
              options={models.map((model) => ({ id: model.id, label: model.name }))}
              value={selection.modelId}
              onChange={(modelId) => {
                setPicked({ agentId: selection.agent.id, modelId });
              }}
            />
          )}
        </>
      }
    />
  );
}
