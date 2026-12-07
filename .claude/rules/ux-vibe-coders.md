---
paths:
  - "src/**/*.{tsx,css}"
---

# UX kuralları (hedef kitle: vibe coder'lar)

Kullanıcı kodu kendisi yazmadı ve her satırını bilmiyor olabilir. Arayüz bunu varsaymalı.

- **Review öncelikli:** açılış ekranı "neyi değiştirdi?" sorusunu cevaplar: değişen dosyalar, eklenen/silinen satır sayıları. Boş bir editörle açılma.
- **Yorum bırakmak tek hamle olmalı:** satır numarasına tıkla veya seçip `Cmd/Ctrl+Enter` → yorum kutusu açılır. Modal açma.
- **Klavye önce:** sık yapılan her aksiyonun kısayolu olsun (sonraki/önceki değişiklik `]` `[`, sonraki dosya, yorum ekle, export). Kısayollar tek bir yerde tanımlı (`src/app/shortcuts.ts`).
- **Jargonu azalt:** "hunk", "HEAD~1" gibi terimleri UI'da gösterme; "değişiklik bloğu", "agent'ın son turu" gibi anlaşılır etiketler kullan.
- **Kaybı önle:** kaydedilmemiş düzenleme ve export edilmemiş yorumlar görünür biçimde işaretlenir; pencere kapanırken uyarılır.
- **Durum her zaman görünür:** dosya diskte dışarıdan değiştiyse (agent hâlâ çalışıyor olabilir) banner göster, sessizce üzerine yazma.
- Boş durumlar (workspace yok, değişiklik yok, yorum yok) ne yapılacağını söyleyen kısa bir metin içerir.
- Erişilebilirlik: tüm butonlarda `aria-label`, odak halkası görünür, renk tek bilgi taşıyıcısı değil (eklenen/silinen satırda ikon/işaret de var).
