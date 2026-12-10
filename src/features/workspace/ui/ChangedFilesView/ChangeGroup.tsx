import { Circle, CircleCheck, Undo2 } from "lucide-react";
import {
  ChangeStatusIcon,
  LineCounts,
  type ChangeRowItem,
} from "@/features/workspace/ui/ChangedFilesView/ChangeRowParts";
import { StageToggle } from "@/features/workspace/ui/StageToggle";
import type { FileChange } from "@/shared/types";
import { cn } from "@/shared/lib";
import { ActionMenu, Button, SelectableList } from "@/shared/ui";

export type ChangeGroupProps = {
  /** "staged" is drawn as its own highlighted block, so what the next commit contains is clear at a glance. */
  kind: "staged" | "unstaged";
  title: string;
  /** Accessible name of the list. */
  label: string;
  items: readonly ChangeRowItem[];
  currentFilePath: string | null;
  onOpenFile: (path: string) => void;
  /** Stages or unstages one change (depending on the group it is in). */
  onToggle: (file: FileChange) => void;
  /** Asks to discard one change (the caller confirms first). */
  onRevert: (file: FileChange) => void;
  /** The group's bulk action, e.g. "Unstage all". */
  bulk: { label: string; onPress: () => void };
};

/** A group of the changes list: the files that are staged, or the ones that are not, with a count and a bulk action. */
export function ChangeGroup({
  kind,
  title,
  label,
  items,
  currentFilePath,
  onOpenFile,
  onToggle,
  onRevert,
  bulk,
}: ChangeGroupProps) {
  const isStagedGroup = kind === "staged";
  return (
    <section
      aria-label={title}
      className={cn("mx-2 mt-2 rounded-lg", isStagedGroup && "border border-primary/40 bg-primary/10")}
    >
      <div className="flex h-8 items-center gap-1.5 pr-1 pl-2.5 text-xs font-medium">
        {isStagedGroup ? (
          <CircleCheck aria-hidden className="size-3.5 shrink-0 text-primary" />
        ) : (
          <Circle aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        )}
        <span className="min-w-0 flex-1 truncate">
          {title} <span className="font-normal text-muted-foreground">· {items.length}</span>
        </span>
        <Button variant="ghost" size="xs" onPress={bulk.onPress}>
          {bulk.label}
        </Button>
      </div>
      <SelectableList
        label={label}
        items={items}
        selectedId={currentFilePath}
        onSelect={onOpenFile}
        className="pt-0"
        renderIcon={(item) => <ChangeStatusIcon file={item.file} />}
        renderActions={(item) => (
          <ActionMenu
            label={`Actions for ${item.file.path}`}
            actions={[
              {
                id: "revert",
                label: "Revert changes",
                icon: <Undo2 aria-hidden />,
                variant: "destructive",
                onAction: () => {
                  onRevert(item.file);
                },
              },
            ]}
          />
        )}
        renderEnd={(item) => (
          <span className="flex items-center gap-1">
            <LineCounts file={item.file} />
            <StageToggle
              name={item.label}
              isStaged={item.isStaged}
              onToggle={() => {
                onToggle(item.file);
              }}
            />
          </span>
        )}
      />
    </section>
  );
}
