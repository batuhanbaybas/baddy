import { useState } from "react";
import { Cpu, ListChecks, Plug } from "lucide-react";
import { useActiveChatId, useConversation } from "@/features/agent/model/chats";
import { useAgentDraft } from "@/features/agent/model/draft";
import {
  buildAgentMessage,
  resolveSelection,
  type AgentSelectionInput,
  type AgentTarget,
} from "@/features/agent/model/selection";
import { modelLabel } from "@/features/agent/lib/models";
import { useModelPreferences, useSelectedAgentId } from "@/features/agent/model/modelPreferences";
import { useAgentsForPicker } from "@/features/agent/model/useAgentModels";
import { useAgentCatalog } from "@/features/agent/model/useAgentCatalog";
import { useClaudeAccount } from "@/features/agent/model/useClaudeAccount";
import { useSendAgentMessage } from "@/features/agent/model/useSendAgentMessage";
import { Button, Composer, ToolbarSelect } from "@/shared/ui";

export type AgentInputProps = {
  /** The workspace the message belongs to, or `null` when none is open (nothing can be sent). */
  target: AgentTarget | null;
  /** Opens where the user connects an agent (the Agents page). */
  onConnectAgent: () => void;
};

/**
 * The message box for instructions and feedback to the agent, with agent / model / mode pickers.
 * Until an agent is connected (the user signed in with their own account) the pickers are replaced by a
 * "Connect an agent" button, so no agent name is shown for an agent that cannot be used.
 * Everything agent-specific (which agents exist, actually sending) lives in the Rust commands.
 */
export function AgentInput({ target, onConnectAgent }: AgentInputProps) {
  const catalog = useAgentCatalog();
  const account = useClaudeAccount();
  const { draft, setDraft } = useAgentDraft();
  const [picked, setPicked] = useState<AgentSelectionInput>({});
  const sendMessage = useSendAgentMessage();
  const conversation = useConversation(target?.workspaceId ?? null);
  const isRunning = conversation.status === "running";

  const isConnected = account.data?.state === "signedIn";
  const isChecking = account.isPending;
  const agents = useAgentsForPicker(catalog.status === "ready" ? catalog.agents : []);
  // The agent is chosen once on the Agents page, so the message box only offers its model and mode.
  const selectedAgentId = useSelectedAgentId();
  const defaultMode = useModelPreferences((state) => state.defaultModes[selectedAgentId ?? agents[0]?.id ?? ""]);
  const selection = resolveSelection(agents, {
    ...(defaultMode === undefined ? {} : { modeId: defaultMode }),
    ...picked,
    ...(selectedAgentId === null ? {} : { agentId: selectedAgentId }),
  });
  // A workspace without a chat yet starts one with the first message; its id is fixed per workspace.
  const chatId = useActiveChatId(target?.workspaceId ?? null) ?? `first-${target?.workspaceId ?? "none"}`;
  const request = isConnected ? buildAgentMessage(selection, draft, target, chatId) : null;
  const models = selection?.agent.models ?? [];
  const modes = selection?.agent.modes ?? [];

  function send() {
    if (!request || !target) return;
    // The turn can take minutes: the message leaves the box now, and comes back if it could not be sent.
    setDraft("");
    sendMessage.mutate(
      { workspaceId: target.workspaceId, request },
      {
        onError: () => {
          setDraft(request.message);
        },
      },
    );
  }

  const placeholder = !isConnected
    ? "Connect an agent to send messages"
    : target === null
      ? "Open a workspace to write to the agent"
      : "Ask the agent to change something…";

  return (
    <Composer
      label="Message to the agent"
      submitLabel="Send to agent"
      placeholder={placeholder}
      value={draft}
      onChange={(value) => {
        setDraft(value);
        sendMessage.reset();
      }}
      onSubmit={send}
      canSubmit={request !== null && !isRunning}
      isPending={isRunning}
      error={null}
      toolbar={
        isConnected ? (
          <>
            {selection && models.length > 1 && (
              <ToolbarSelect
                label="Model"
                icon={<Cpu aria-hidden />}
                options={models.map((model) => ({ id: model.id, label: modelLabel(model) }))}
                value={selection.modelId}
                onChange={(modelId) => {
                  setPicked({ ...picked, agentId: selection.agent.id, modelId });
                }}
              />
            )}
            {selection && modes.length > 1 && (
              <ToolbarSelect
                label="Mode"
                icon={<ListChecks aria-hidden />}
                options={modes.map((mode) => ({ id: mode.id, label: mode.name }))}
                value={selection.modeId}
                onChange={(modeId) => {
                  setPicked({ ...picked, agentId: selection.agent.id, modeId });
                }}
              />
            )}
          </>
        ) : (
          !isChecking && (
            <Button variant="ghost" size="sm" onPress={onConnectAgent}>
              <Plug aria-hidden />
              Connect an agent
            </Button>
          )
        )
      }
    />
  );
}
