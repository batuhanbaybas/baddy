---
paths:
  - "src/features/review/**"
  - "src/shared/types/**"
  - "src-tauri/src/commands/review.rs"
---

# Review domain kuralları

Bu, ürünün kalbi. Burada yapılan hata kullanıcının feedback'ini kaybettirir.

## Model
- **ReviewSession**: bir workspace'teki bir review turu (`id`, `workspaceRoot`, `baseRef`, `createdAt`, `comments`).
- **Comment**: `id`, `filePath` (workspace'e göre relatif), `side` (`"old" | "new"`), `anchor`, `body` (markdown), `kind` (`"issue" | "question" | "suggestion" | "praise"`), `status` (`"open" | "resolved"`), `createdAt`.
- **Anchor**: `startLine`, `endLine` (1 tabanlı, dahil), ayrıca `lineText` (o satırların içeriği) ve `contextBefore`/`contextAfter` (2-3 satır). Satır numarası tek başına yeterli değil.
- **Suggestion** yorumu, `suggestedCode` alanında önerilen yeni kodu taşır.

## Anchor yeniden eşleştirme
- Dosya değiştiğinde (agent yeni tur yaptı, kullanıcı düzenledi) yorumları **silme**. Önce aynı satır numarasında `lineText` eşleşiyor mu bak; yoksa `lineText` + context ile en yakın konumu ara; bulunamazsa yorumu `outdated` olarak işaretle ve kullanıcıya göster.
- Bu mantık saf fonksiyon olarak yazılır ve test edilir.

## Kalıcılık
- Review verisi workspace içinde `.baddy/reviews/<sessionId>.json` dosyasına yazılır (agent'ın da okuyabilmesi için). Format versiyonlu: `{ "version": 1, ... }`.
- Şema değişirse version'ı artır ve eski versiyonu okuyan migration yaz.
- Yazma atomik: önce geçici dosyaya yaz, sonra rename.

## Agent'a export
- Export, agent'a doğrudan yapıştırılabilir bir markdown prompt üretir: dosya yolu, satır aralığı, ilgili kod snippet'i, yorum, (varsa) önerilen kod.
- Sadece `open` yorumlar export edilir; `resolved` olanlar hariç.
- Export formatını değiştirirsen örnek çıktıyı testte sabitle (snapshot).
