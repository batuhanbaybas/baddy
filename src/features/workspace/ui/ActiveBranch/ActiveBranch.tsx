import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { gitBranchesQueryOptions } from "@/features/workspace/api/queries";
import { deletableBranches } from "@/features/workspace/lib/branches";
import { useActiveProject } from "@/features/workspace/model/store";
import { useBranchActions } from "@/features/workspace/model/useBranchActions";
import { useGitStatus } from "@/features/workspace/model/useGitStatus";
import { Dialog } from "@/shared/ui";
import { BranchMenu } from "./BranchMenu";
import { DeleteBranchForm } from "./DeleteBranchForm";
import { NewBranchForm } from "./NewBranchForm";

export type ActiveBranchProps = {
  /** The branch changed, so the files on disk changed: the host leaves the open file. */
  onSwitched: () => void;
};

/**
 * The active workspace's branch as a menu (switch, new, delete), in the center title bar so the branch is always
 * in sight. Pushing lives under the changed files. Nothing shows without a local git folder or on a detached HEAD.
 */
export function ActiveBranch({ onSwitched }: ActiveBranchProps) {
  const folderPath = useActiveProject()?.folder?.path ?? null;
  if (folderPath === null) return null;
  return <ProjectBranch key={folderPath} projectPath={folderPath} onSwitched={onSwitched} />;
}

function ProjectBranch({ projectPath, onSwitched }: { projectPath: string; onSwitched: () => void }) {
  const { branch, sync } = useGitStatus(projectPath);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [dialog, setDialog] = useState<"new" | "delete" | null>(null);
  const branches = useQuery(gitBranchesQueryOptions(projectPath, isMenuOpen || dialog !== null)).data ?? [];
  const actions = useBranchActions(projectPath, onSwitched);
  if (branch === null) return null;
  const others = deletableBranches(branches, branch);

  return (
    <>
      <BranchMenu
        branch={branch}
        ahead={sync?.hasRemote === true ? sync.ahead : 0}
        branches={branches}
        isBusy={actions.isBusy}
        onOpenChange={setIsMenuOpen}
        onSwitch={actions.switchTo}
        onNew={() => {
          setDialog("new");
        }}
        onDelete={() => {
          setDialog("delete");
        }}
      />
      <Dialog
        isOpen={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
      >
        {dialog === "new" && (
          <NewBranchForm
            current={branch}
            existing={branches}
            onCreate={actions.create}
            onClose={() => {
              setDialog(null);
            }}
          />
        )}
        {dialog === "delete" && others.length > 0 && (
          <DeleteBranchForm
            branches={others}
            onDelete={actions.remove}
            onClose={() => {
              setDialog(null);
            }}
          />
        )}
      </Dialog>
    </>
  );
}
