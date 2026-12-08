import type { ReactNode } from "react";
import { FileDiff, FileMinus, FilePen, FilePlus, FileSymlink, FolderOpen, GitBranch, RefreshCw } from "lucide-react";
import { changeTotals, describeChange, splitPath } from "@/features/workspace/lib/changes";
import { useActiveProject } from "@/features/workspace/model/store";
import { useProjectChanges } from "@/features/workspace/model/useProjectChanges";
import type { ChangeStatus, FileChange, LocalProject } from "@/shared/types";
import { Button, EmptyState, SelectableList } from "@/shared/ui";

export type ChangedFilesViewProps = {
  /** The file open in the editor (project-relative), highlighted in the list. */
  currentFilePath: string | null;
  onOpenFile: (path: string) => void;
};

// Each status has its own icon, so color is never the only signal.
const statusIcons: Readonly<Record<ChangeStatus, ReactNode>> = {
  added: <FilePlus aria-hidden className="!text-diff-added-foreground" />,
  modified: <FilePen aria-hidden />,
  deleted: <FileMinus aria-hidden className="!text-diff-removed-foreground" />,
  renamed: <FileSymlink aria-hidden />,
};

/** What the agent changed in the active workspace's project since its last commit. */
export function ChangedFilesView(props: ChangedFilesViewProps) {
  const project = useActiveProject();

  if (!project) {
    return (
      <EmptyState
        icon={<FolderOpen aria-hidden />}
        title="No workspace selected"
        description="Select or create a workspace to see what the agent changed."
      />
    );
  }
  if (!project.folder) {
    return (
      <EmptyState
        icon={<FileDiff aria-hidden />}
        title="No local folder"
        description={`${project.name} is not linked to a folder on this computer yet.`}
      />
    );
  }
  return <ChangeList key={project.folder.path} folder={project.folder} {...props} />;
}

function LineCounts({ file }: { file: FileChange }) {
  if (file.isBinary) return <span className="text-xs text-muted-foreground">binary</span>;
  return (
    <span aria-hidden className="flex gap-1.5 font-mono text-xs tabular-nums">
      {file.additions > 0 && <span className="text-diff-added-foreground">+{file.additions}</span>}
      {file.deletions > 0 && <span className="text-diff-removed-foreground">−{file.deletions}</span>}
    </span>
  );
}

function ChangeList({ folder, currentFilePath, onOpenFile }: ChangedFilesViewProps & { folder: LocalProject }) {
  const { state, refresh } = useProjectChanges(folder.path);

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
      </>
    );
  }

  const totals = changeTotals(changes.files);
  const items = changes.files.map((file) => {
    const { name, folder: directory } = splitPath(file.path);
    return { id: file.path, label: name, detail: directory, file };
  });

  return (
    <>
      {header(
        `${String(totals.files)} ${totals.files === 1 ? "file" : "files"} · +${String(totals.additions)} −${String(totals.deletions)}`,
      )}
      <SelectableList
        label={`Changed files in ${folder.name}`}
        items={items}
        selectedId={currentFilePath}
        onSelect={onOpenFile}
        renderIcon={(item) => (
          <span title={describeChange(item.file)} className="flex">
            {statusIcons[item.file.status]}
            <span className="sr-only">{describeChange(item.file)}</span>
          </span>
        )}
        renderEnd={(item) => <LineCounts file={item.file} />}
      />
    </>
  );
}
