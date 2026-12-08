import { useState, useTransition } from "react";
import { Bot, Cpu } from "lucide-react";
import { sendAgentMessage } from "@/features/agent/api/agents";
import { useAgentDraft } from "@/features/agent/model/draft";
import {
  buildAgentMessage,
  resolveSelection,
  type AgentCatalog,
  type AgentSelectionInput,
} from "@/features/agent/model/selection";
import { toAppError } from "@/lib/tauri";
import { Composer, ToolbarSelect } from "@/shared/ui";

export type AgentInputProps = {
  /** Agents from Rust (`list_agents`), loaded by the workbench route. */
  catalog: AgentCatalog;
};

/**
 * The message box for instructions and feedback to the agent, with agent/model pickers.
 * Everything agent-specific (which agents exist, actually sending) lives in the Rust commands.
 */
export function AgentInput({ catalog }: AgentInputProps) {
  const { draft, setDraft } = useAgentDraft();
  const [picked, setPicked] = useState<AgentSelectionInput>({});
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const agents = catalog.status === "ready" ? catalog.agents : [];
  const selection = resolveSelection(agents, picked);
  const request = buildAgentMessage(selection, draft);
  const models = selection?.agent.models ?? [];

  function send() {
    if (!request) return;
    startTransition(async () => {
      try {
        await sendAgentMessage(request);
        startTransition(() => {
          setDraft("");
          setError(null);
        });
      } catch (sendError: unknown) {
        startTransition(() => {
          setError(toAppError(sendError).message);
        });
      }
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
        setError(null);
      }}
      onSubmit={send}
      canSubmit={request !== null}
      isPending={isPending}
      error={error}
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
            placeholder={catalog.status === "error" ? "Agents unavailable" : "No agents"}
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
