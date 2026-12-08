// Public API of the agent feature — the only export surface.
export { loadAgentCatalog } from "./api/loadAgentCatalog";
export { useAppendToAgentDraft } from "./model/draft";
export type { AgentCatalog } from "./model/selection";
export { AgentInput } from "./ui/AgentInput";
export type { AgentInputProps } from "./ui/AgentInput";
export { AgentPanel } from "./ui/AgentPanel";
