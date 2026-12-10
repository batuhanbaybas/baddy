import { pendingPermission, type Conversation } from "@/features/agent/lib/conversation";

/** What the agent of a workspace is doing right now, for the workspace list. */
export type AgentWorkState = "idle" | "working" | "asking";

/** `asking`: waiting for the user's answer (it comes first: nothing moves until the user decides). */
export function agentActivity(conversation: Conversation): AgentWorkState {
  if (pendingPermission(conversation)) return "asking";
  return conversation.status === "running" ? "working" : "idle";
}

/** The activity of every workspace that has a conversation. */
export function activitiesOf(byWorkspace: Readonly<Record<string, Conversation>>): Record<string, AgentWorkState> {
  return Object.fromEntries(Object.entries(byWorkspace).map(([id, conversation]) => [id, agentActivity(conversation)]));
}

/** How the activity reads in words (tooltips, screen readers); `null` when there is nothing to say. */
export function activityLabel(activity: AgentWorkState): string | null {
  if (activity === "working") return "Agent is working";
  if (activity === "asking") return "Agent is waiting for your answer";
  return null;
}
