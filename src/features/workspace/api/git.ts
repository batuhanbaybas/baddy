import { call } from "@/lib/tauri";
import type { CommitSummary, GitStatus } from "@/shared/types";

/** The checked-out branch and the staged paths of a project. */
export function gitStatusOfProject(projectPath: string): Promise<GitStatus> {
  return call<GitStatus>("git_status_of_project", { projectPath });
}

/** Stages these project-relative paths (explicit user action). */
export async function stageFiles(projectPath: string, paths: string[]): Promise<void> {
  await call<null>("stage_files_of_project", { projectPath, paths });
}

/** Unstages these paths; the files keep their edits. */
export async function unstageFiles(projectPath: string, paths: string[]): Promise<void> {
  await call<null>("unstage_files_of_project", { projectPath, paths });
}

/** Commits what is staged (explicit user action). Rejects for an empty message or when nothing is staged. */
export function commitStaged(projectPath: string, message: string): Promise<CommitSummary> {
  return call<CommitSummary>("commit_staged_of_project", {
    projectPath,
    message,
  });
}

/**
 * Asks the agent to write a commit message for what is staged. It reads only the staged diff, in its own
 * short session apart from the workspace's conversation, and nothing is committed. Rejects when nobody is
 * signed in, nothing is staged or the agent gave no message.
 */
export function suggestCommitMessage(projectPath: string, workspaceId: string, modelId: string): Promise<string> {
  return call<string>("suggest_commit_message", { projectPath, workspaceId, modelId });
}

/**
 * Discards the changes of these paths (the user confirmed it): a file in the last commit gets its committed
 * content back (a copy of what is discarded is kept in the project's `.baddy/reverted`); a new file goes to the Trash.
 */
export async function revertFiles(projectPath: string, paths: string[]): Promise<void> {
  await call<null>("revert_project_files", { projectPath, paths });
}

/** Pushes the checked-out branch to its remote, publishing it the first time (explicit user action; never forces). */
export async function pushProject(projectPath: string): Promise<void> {
  await call<null>("push_project", { projectPath });
}

/** The project's local branch names, sorted. */
export function listBranches(projectPath: string): Promise<string[]> {
  return call<string[]>("list_project_branches", { projectPath });
}

/** Creates a branch from the current commit and switches to it (explicit user action). */
export async function createBranch(projectPath: string, name: string): Promise<void> {
  await call<null>("create_project_branch", { projectPath, name });
}

/** Switches to a local branch; git refuses when uncommitted changes would be overwritten. */
export async function switchBranch(projectPath: string, name: string): Promise<void> {
  await call<null>("switch_project_branch", { projectPath, name });
}

/** Deletes a local branch that is not checked out and whose commits are on another branch too. */
export async function deleteBranch(projectPath: string, name: string): Promise<void> {
  await call<null>("delete_project_branch", { projectPath, name });
}
