import { useState, type ReactNode } from "react";
import { FileDiff, GitBranch, RefreshCw } from "lucide-react";
import { changeTotals, splitPath } from "@/features/workspace/lib/changes";
import { partitionStaged, pathsOf } from "@/features/workspace/lib/git";
import { useGitActions } from "@/features/workspace/model/useGitActions";
import { useGitStatus } from "@/features/workspace/model/useGitStatus";
import { useProjectChanges } from "@/features/workspace/model/useProjectChanges";
import { CommitBox } from "@/features/workspace/ui/CommitBox";
import { PushBar } from "@/features/workspace/ui/PushBar";
import { ChangeGroup } from "@/features/workspace/ui/ChangedFilesView/ChangeGroup";
import type { ChangeRowItem } from "@/features/workspace/ui/ChangedFilesView/ChangeRowParts";
import type { FileChange, LocalProject } from "@/shared/types";
import { RevertDialog } from "@/features/workspace/ui/RevertConfirm";
import { Button, EmptyState } from "@/shared/ui";

export type ChangeListProps = {
  folder: LocalProject;
  /** The file open in the editor (project-relative), highlighted in the list. */
  currentFilePath: string | null;
  onOpenFile: (path: string) => void;
  /** The open file was reverted away (its tab closed): leave it. */
  onCurrentFileRemoved: () => void;
};

/** The project's changed files with their stage switches, and the commit box under them. */
export function ChangeList({ folder, currentFilePath, onOpenFile, onCurrentFileRemoved }: ChangeListProps) {
  const { state, refresh } = useProjectChanges(folder.path);
  const { staged, sync } = useGitStatus(folder.path);
  const git = useGitActions(folder.path);
  // The change waiting for the user's confirmation to be discarded.
  const [reverting, setReverting] = useState<FileChange | null>(null);

  // Pinned under the list: the commit box when something changed, and Push when commits wait to be sent.
  const bottom = (commit?: ReactNode) => (
    <div className="sticky bottom-0 mt-auto bg-sidebar">
      {commit}
      <PushBar sync={sync} isPushing={git.isPushing} onPush={git.push} />
    </div>
  );

  const header = (summary: string) => (
    <div className="flex h-8 items-center gap-2 pt-2 pr-2 pl-3">
      <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{summary}</span>
      <Button variant="ghost" size="icon-xs" aria-label="Refresh changes" onPress={refresh}>
        <RefreshCw aria-hidden />
      </Button>
    </div>
  );

  if (state.status === "loading") return header("Looking for changes…");
  if (state.status === "error") {
    return (
      <>
        {header("Changes")}
        <EmptyState icon={<FileDiff aria-hidden />} title="Changes could not be read" description={state.message} />
      </>
    );
  }

  const { changes } = state;
  if (!changes.isGitRepo) {
    return (
      <EmptyState
        icon={<GitBranch aria-hidden />}
        title="Not a git repository"
        description="baddy compares files with the last commit. Initialize git in this folder to see what the agent changed."
      />
    );
  }
  if (changes.files.length === 0) {
    return (
      <>
        {header("No changes")}
        <EmptyState
          icon={<FileDiff aria-hidden />}
          title="No changes yet"
          description="Everything matches the last commit. Files the agent changes show up here automatically."
        />
        {bottom()}
      </>
    );
  }

  const totals = changeTotals(changes.files);
  const rows: ChangeRowItem[] = changes.files.map((file) => {
    const { name, folder: directory } = splitPath(file.path);
    return { id: file.path, label: name, detail: directory, file, isStaged: staged.has(file.path) };
  });
  const { staged: stagedRows, unstaged: unstagedRows } = partitionStaged(rows);
  const toggle = (file: FileChange) => {
    if (staged.has(file.path)) git.unstage(pathsOf(file));
    else git.stage(pathsOf(file));
  };
  const groupProps = {
    currentFilePath,
    onOpenFile,
    onToggle: toggle,
    onRevert: setReverting,
  };

  return (
    <>
      {header(
        `${String(totals.files)} ${totals.files === 1 ? "file" : "files"} · +${String(totals.additions)} −${String(totals.deletions)}`,
      )}
      {stagedRows.length > 0 && (
        <ChangeGroup
          kind="staged"
          title="Staged"
          label={`Staged files in ${folder.name}`}
          items={stagedRows}
          bulk={{
            label: "Unstage all",
            onPress: () => {
              git.unstage(stagedRows.flatMap((row) => pathsOf(row.file)));
            },
          }}
          {...groupProps}
        />
      )}
      {unstagedRows.length > 0 && (
        <ChangeGroup
          kind="unstaged"
          title={stagedRows.length > 0 ? "Not staged" : "Changes"}
          label={`Changed files in ${folder.name}`}
          items={unstagedRows}
          bulk={{
            label: "Stage all",
            onPress: () => {
              git.stage(unstagedRows.flatMap((row) => pathsOf(row.file)));
            },
          }}
          {...groupProps}
        />
      )}
      <RevertDialog
        file={reverting}
        onRevert={async (file) => {
          const paths = pathsOf(file);
          await git.revert(paths);
          if (currentFilePath !== null && paths.includes(currentFilePath)) onCurrentFileRemoved();
        }}
        onClose={() => {
          setReverting(null);
        }}
      />
      {bottom(
        <CommitBox
          stagedCount={stagedRows.length}
          isCommitting={git.isCommitting}
          isWriting={git.isSuggesting}
          onCommit={git.commit}
          onSuggest={git.suggestMessage}
        />,
      )}
    </>
  );
}
