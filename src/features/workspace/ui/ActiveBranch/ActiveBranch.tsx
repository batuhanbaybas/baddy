import { useActiveProject } from "@/features/workspace/model/store";
import { useGitActions } from "@/features/workspace/model/useGitActions";
import { useGitStatus } from "@/features/workspace/model/useGitStatus";
import { BranchBar } from "./BranchBar";

/**
 * The active workspace's branch, with Push when commits wait to be sent. It sits in the center title bar so the
 * branch is always in sight, whichever pane is open. Nothing shows without a local git folder or on a detached HEAD.
 */
export function ActiveBranch() {
  const folderPath = useActiveProject()?.folder?.path ?? null;
  if (folderPath === null) return null;
  return <ProjectBranch key={folderPath} projectPath={folderPath} />;
}

function ProjectBranch({ projectPath }: { projectPath: string }) {
  const { branch, sync } = useGitStatus(projectPath);
  const git = useGitActions(projectPath);
  if (branch === null) return null;
  return <BranchBar branch={branch} sync={sync} isPushing={git.isPushing} onPush={git.push} />;
}
