// Public API of the agent feature — the only export surface.
export { agentsQueryOptions } from "./api/queries";
export { useAppendToAgentDraft } from "./model/draft";
export type { AgentCatalog } from "./model/selection";
export { AgentInput } from "./ui/AgentInput";
export { AgentPanel } from "./ui/AgentPanel";
export { AgentsPage } from "./ui/AgentsPage";
export { AgentActivity } from "./ui/AgentActivity";
export { ConversationDrawer } from "./ui/ConversationDrawer";
export { useConversationExpanded, useToggleConversationDrawer } from "./model/drawer";
export { useChatsPersistence } from "./model/useChatsPersistence";
export { useNewChat } from "./model/useNewChat";
export type { AgentTarget } from "./model/selection";
export { useAgentActivities } from "./model/chats";
export { activityLabel } from "./lib/activity";
export type { AgentWorkState } from "./lib/activity";
export { ChatList } from "./ui/ChatList";
