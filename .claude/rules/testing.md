---
paths:
  - "src/**/*.test.{ts,tsx}"
  - "src/lib/**"
  - "src/features/review/**"
  - "src-tauri/src/**"
---

# Test kuralları

- Frontend: Vitest. Test dosyası test edilen dosyanın yanında: `anchor.ts` → `anchor.test.ts`.
- Rust: aynı dosyada `#[cfg(test)] mod tests`. Dosya sistemi gerektiren testlerde `tempfile` ile geçici dizin kullan.
- **Zorunlu test kapsamı:** anchor yeniden eşleştirme, diff/hunk parse, export formatı, review dosyası okuma/yazma ve migration, path traversal kontrolü.
- UI component testleri isteğe bağlı; saf mantığı component'ten çıkarıp onu test et.
- Test, gerçek kullanıcı dosyalarına veya repo'nun kendi `.baddy/` klasörüne asla yazmaz.
