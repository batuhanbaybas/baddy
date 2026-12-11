import { ArrowUp, Check, ChevronDown, GitBranch, Plus, Trash2 } from "lucide-react";
import { Button, DropdownMenu, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/shared/ui";

export type BranchMenuProps = {
  branch: string;
  /** Commits that are only on this computer (shown next to the name), `0` when none or nothing to push to. */
  ahead: number;
  /** The local branches; empty until the menu was opened. */
  branches: readonly string[];
  isBusy: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSwitch: (name: string) => void;
  onNew: () => void;
  onDelete: () => void;
};

const BRANCH_PREFIX = "branch:";

/** The checked-out branch as a button that opens the list of branches, with New branch and Delete branch below it. */
export function BranchMenu({
  branch,
  ahead,
  branches,
  isBusy,
  onOpenChange,
  onSwitch,
  onNew,
  onDelete,
}: BranchMenuProps) {
  return (
    <DropdownMenuTrigger onOpenChange={onOpenChange}>
      <Button
        variant="outline"
        size="xs"
        isDisabled={isBusy}
        aria-label={`Current branch: ${branch}. Open the branch menu`}
        className="max-w-56 min-w-0 gap-1.5 font-medium"
      >
        <GitBranch aria-hidden className="text-muted-foreground" />
        <span className="truncate">{branch}</span>
        {ahead > 0 && (
          <span title={`${String(ahead)} commits are not pushed yet`} className="flex items-center text-primary">
            <ArrowUp aria-hidden />
            {ahead}
          </span>
        )}
        <ChevronDown aria-hidden className="text-muted-foreground" />
      </Button>
      <DropdownMenu
        placement="bottom end"
        className="max-h-80 w-64"
        onAction={(key) => {
          const id = String(key);
          if (id === "new") onNew();
          else if (id === "delete") onDelete();
          else if (id.startsWith(BRANCH_PREFIX) && id !== `${BRANCH_PREFIX}${branch}`) {
            onSwitch(id.slice(BRANCH_PREFIX.length));
          }
        }}
      >
        {(branches.length > 0 ? branches : [branch]).map((name) => (
          <DropdownMenuItem key={name} id={`${BRANCH_PREFIX}${name}`} textValue={name}>
            <Check aria-hidden className={name === branch ? "" : "invisible"} />
            <span className="truncate">{name}</span>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem id="new" textValue="New branch">
          <Plus aria-hidden />
          New branch…
        </DropdownMenuItem>
        <DropdownMenuItem id="delete" textValue="Delete branch" variant="destructive" isDisabled={branches.length < 2}>
          <Trash2 aria-hidden />
          Delete branch…
        </DropdownMenuItem>
      </DropdownMenu>
    </DropdownMenuTrigger>
  );
}
