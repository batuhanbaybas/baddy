import { EmptyState } from "@/shared/ui";

export function App() {
  return (
    <main>
      <EmptyState
        title="Henüz bir workspace açılmadı"
        description="Agent'ın değişikliklerini incelemek için bir proje klasörü aç."
      />
    </main>
  );
}
