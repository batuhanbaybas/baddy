import { EmptyState } from "@/shared/ui";

export function App() {
  return (
    <main className="h-full">
      <EmptyState
        title="No workspace open yet"
        description="Open a project folder to review the agent's changes."
      />
    </main>
  );
}
