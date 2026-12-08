import { useWorkspaceComments } from "@/features/review";
import { exportableComments, formatFeedbackPrompt } from "@/features/export/lib/feedbackPrompt";

export type FeedbackPrompt = {
  /** How many comments go to the agent. */
  count: number;
  /** The markdown prompt; `""` when there is nothing to send. */
  prompt: string;
};

/** The active workspace's review comments as a prompt for the agent. */
export function useFeedbackPrompt(workspaceId: string | null): FeedbackPrompt {
  const comments = useWorkspaceComments(workspaceId ?? "");
  return { count: exportableComments(comments).length, prompt: formatFeedbackPrompt(comments) };
}
