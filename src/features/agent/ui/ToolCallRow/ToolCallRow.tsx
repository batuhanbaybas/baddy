import type { ReactNode } from "react";
import {
  CircleAlert,
  CircleCheck,
  FileText,
  Globe,
  LoaderCircle,
  Pencil,
  Search,
  SquareTerminal,
  Trash2,
  Wrench,
} from "lucide-react";
import type { ToolKind, ToolOutput, ToolStatus } from "@/shared/types";

const kindIcons: Record<ToolKind, ReactNode> = {
  read: <FileText aria-hidden />,
  edit: <Pencil aria-hidden />,
  delete: <Trash2 aria-hidden />,
  move: <Pencil aria-hidden />,
  search: <Search aria-hidden />,
  execute: <SquareTerminal aria-hidden />,
  think: <Wrench aria-hidden />,
  fetch: <Globe aria-hidden />,
  switchMode: <Wrench aria-hidden />,
  other: <Wrench aria-hidden />,
};

const statusIcons: Record<ToolStatus, { icon: ReactNode; label: string }> = {
  pending: { icon: <LoaderCircle aria-hidden className="animate-spin" />, label: "Waiting" },
  inProgress: { icon: <LoaderCircle aria-hidden className="animate-spin" />, label: "Running" },
  completed: { icon: <CircleCheck aria-hidden className="text-success-foreground" />, label: "Done" },
  failed: { icon: <CircleAlert aria-hidden className="text-destructive" />, label: "Failed" },
};

export type ToolCallRowProps = {
  title: string;
  kind: ToolKind;
  status: ToolStatus;
  content: readonly ToolOutput[];
};

/** One thing the agent did (read a file, ran a command, edited a file), with its progress. */
export function ToolCallRow({ title, kind, status, content }: ToolCallRowProps) {
  const edited = content.filter((output) => output.type === "diff");
  const state = statusIcons[status];
  return (
    <li className="flex flex-col gap-1 rounded-md border bg-card px-3 py-2 text-sm">
      <div className="flex items-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0">
        <span className="text-muted-foreground">{kindIcons[kind]}</span>
        <span className="min-w-0 flex-1 truncate">{title}</span>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          {state.icon}
          <span className="sr-only">{state.label}</span>
        </span>
      </div>
      {edited.length > 0 && (
        <ul className="ml-6 flex flex-col text-xs text-muted-foreground">
          {edited.map((output) => (
            <li key={output.path} className="truncate font-mono" title={output.path}>
              {output.path}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
