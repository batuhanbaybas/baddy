import type { ReactNode } from "react";
import styles from "./EmptyState.module.css";

export type EmptyStateProps = {
  title: string;
  description?: string;
  icon?: ReactNode;
  /** Kullanıcıyı bir sonraki adıma yönlendiren aksiyon (genelde Button). */
  action?: ReactNode;
};

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <section className={styles.root}>
      {icon}
      <h2 className={styles.title}>{title}</h2>
      {description && <p className={styles.description}>{description}</p>}
      {action}
    </section>
  );
}
