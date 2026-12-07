import type { ReactNode } from "react";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/shared/ui/primitives";

export type EmptyStateProps = {
  title: string;
  description?: string;
  icon?: ReactNode;
  /** Action that guides the user to the next step (usually a Button). */
  action?: ReactNode;
};

/** Standard empty state: one title, an optional hint and an optional next-step action. */
export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <Empty className="h-full">
      <EmptyHeader>
        {icon && <EmptyMedia variant="icon">{icon}</EmptyMedia>}
        <EmptyTitle>{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  );
}
